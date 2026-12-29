# -*- coding: utf-8 -*-
"""把关帝灵签 WebView 壳工程构建成已签名 APK（不依赖 Gradle / Android Studio）。

用法：
    python android/build.py

工具链缓存在 ~/.workbuddy/cache/android-toolchain/（可用环境变量 GUANDI_TOOLCHAIN 覆盖）：
    jdk/jdk-17.0.2            OpenJDK 17（javac / java / keytool）
    sdk/build-tools/34.0.0    aapt2 / d8 / zipalign / apksigner
    sdk/platforms/android-35  android.jar

产物：
    dist/关帝灵签_v<版本>.apk
"""
import glob
import hashlib
import os
import shutil
import subprocess
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, "app", "src", "main")
BUILD = os.path.join(HERE, "build")
DIST = os.path.join(ROOT, "dist")
SITE_HTML = os.path.join(ROOT, "site", "index.html")
KEYSTORE = os.path.join(HERE, "keystore", "guandi-release.keystore")

APP_NAME = "关帝灵签"
VERSION_NAME = "1.0.0"
VERSION_CODE = 1
MIN_SDK = 24
TARGET_SDK = 34
PACKAGE = "com.guandi.lingqian"
KEY_ALIAS = "guandi"
# 发布签名口令（自建应用，非上架商店用；升级 APK 必须沿用同一 keystore）
KEY_PASS = "guandi-lingqian-2026"

TOOLCHAIN = os.environ.get("GUANDI_TOOLCHAIN") or os.path.join(
    os.path.expanduser("~"), ".workbuddy", "cache", "android-toolchain")


def log(msg):
    print("[build] " + msg, flush=True)


def run(cmd, **kw):
    log("$ " + " ".join(os.path.basename(c) for c in cmd[:4]) + (" ..." if len(cmd) > 4 else ""))
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, **kw)
    out = r.stdout.decode("utf-8", "replace") if r.stdout else ""
    if r.returncode != 0:
        sys.stderr.write(out + "\n")
        raise SystemExit("命令失败（exit %d）：%s" % (r.returncode, cmd[0]))
    return out.strip()


def find_toolchain():
    jdk = None
    for cand in [os.path.join(TOOLCHAIN, "jdk")] + glob.glob(os.path.join(TOOLCHAIN, "jdk*")):
        for root, _dirs, files in os.walk(cand):
            if "javac.exe" in files or "javac" in files:
                jdk = root
                break
        if jdk:
            break
    if not jdk:
        raise SystemExit("未找到 JDK（%s）" % TOOLCHAIN)
    sdk = os.path.join(TOOLCHAIN, "sdk")
    bts = sorted(glob.glob(os.path.join(sdk, "build-tools", "*")))
    if not bts:
        raise SystemExit("未找到 build-tools（%s）" % sdk)
    bt = bts[-1]
    jars = glob.glob(os.path.join(sdk, "platforms", "android-*", "android.jar"))
    if not jars:
        raise SystemExit("未找到 android.jar（%s）" % sdk)
    android_jar = sorted(jars)[-1]
    exe = ".exe" if os.name == "nt" else ""
    tools = {
        "java": os.path.join(jdk, "java" + exe),
        "javac": os.path.join(jdk, "javac" + exe),
        "keytool": os.path.join(jdk, "keytool" + exe),
        "aapt2": os.path.join(bt, "aapt2" + exe),
        "zipalign": os.path.join(bt, "zipalign" + exe),
        "d8": os.path.join(bt, "lib", "d8.jar"),
        "apksigner": os.path.join(bt, "lib", "apksigner.jar"),
        "android_jar": android_jar,
    }
    for k in ("java", "javac", "keytool", "aapt2", "zipalign", "d8", "apksigner", "android_jar"):
        if not os.path.exists(tools[k]):
            raise SystemExit("工具链缺少：%s（%s）" % (k, tools[k]))
    return tools


def build_apk(tools, log_print=log):
    log_print("工具链：" + TOOLCHAIN)
    if not os.path.exists(SITE_HTML):
        raise SystemExit("缺少网页版：%s" % SITE_HTML)

    # 1) 同步网页版到 assets（APK 内离线页面）
    assets = os.path.join(SRC, "assets")
    os.makedirs(assets, exist_ok=True)
    shutil.copyfile(SITE_HTML, os.path.join(assets, "index.html"))
    log_print("同步 assets/index.html（%d 字节）" % os.path.getsize(SITE_HTML))

    # 2) 清理 build 目录
    if os.path.isdir(BUILD):
        shutil.rmtree(BUILD)
    for sub in ("gen", "classes", "dex"):
        os.makedirs(os.path.join(BUILD, sub))

    res_dir = os.path.join(SRC, "res")
    manifest = os.path.join(SRC, "AndroidManifest.xml")
    android_jar = tools["android_jar"]

    # 3) 编译资源
    res_zip = os.path.join(BUILD, "res.zip")
    run([tools["aapt2"], "compile", "--dir", res_dir, "-o", res_zip])

    # 4) 链接资源 + manifest + assets → base.apk + 生成 R.java
    base_apk = os.path.join(BUILD, "base.apk")
    gen_dir = os.path.join(BUILD, "gen")
    run([
        tools["aapt2"], "link",
        "-o", base_apk,
        "-I", android_jar,
        "--manifest", manifest,
        "-R", res_zip,
        "--java", gen_dir,
        "--min-sdk-version", str(MIN_SDK),
        "--target-sdk-version", str(TARGET_SDK),
        "--version-code", str(VERSION_CODE),
        "--version-name", VERSION_NAME,
        "-A", assets,
        "--auto-add-overlay",
    ])

    # 5) 编译 Java
    classes = os.path.join(BUILD, "classes")
    r_java = os.path.join(gen_dir, "com", "guandi", "lingqian", "R.java")
    main_java = os.path.join(SRC, "java", "com", "guandi", "lingqian", "MainActivity.java")
    if not os.path.exists(r_java):
        raise SystemExit("R.java 未生成：%s" % r_java)
    out = run([
        tools["javac"], "-encoding", "UTF-8", "-source", "8", "-target", "8",
        "-Xlint:-options", "-nowarn",
        "-bootclasspath", android_jar, "-classpath", android_jar,
        "-d", classes, r_java, main_java,
    ])
    if out:
        log_print(out)

    # 6) d8 → classes.dex
    dex_dir = os.path.join(BUILD, "dex")
    class_files = sorted(glob.glob(os.path.join(classes, "**", "*.class"), recursive=True))
    if not class_files:
        raise SystemExit("没有编译出 class 文件")
    run([
        tools["java"], "-cp", tools["d8"], "com.android.tools.r8.D8",
        "--release", "--min-api", str(MIN_SDK), "--lib", android_jar,
        "--output", dex_dir,
    ] + class_files)

    # 7) 把 classes.dex 装进 APK（保留原有条目压缩方式，resources.arsc 保持不压缩）
    unsigned = os.path.join(BUILD, "unsigned.apk")
    dex_file = os.path.join(dex_dir, "classes.dex")
    with zipfile.ZipFile(base_apk) as zin, zipfile.ZipFile(unsigned, "w") as zout:
        for info in zin.infolist():
            zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
            zi.compress_type = info.compress_type
            zi.external_attr = info.external_attr
            zout.writestr(zi, zin.read(info.filename))
        zout.write(dex_file, "classes.dex", compress_type=zipfile.ZIP_DEFLATED)

    # 8) 对齐
    aligned = os.path.join(BUILD, "aligned.apk")
    run([tools["zipalign"], "-f", "-p", "4", unsigned, aligned])

    # 9) 签名密钥（首次自动生成，之后复用）
    if not os.path.exists(KEYSTORE):
        os.makedirs(os.path.dirname(KEYSTORE), exist_ok=True)
        run([
            tools["keytool"], "-genkeypair",
            "-keystore", KEYSTORE, "-storetype", "PKCS12",
            "-alias", KEY_ALIAS, "-keyalg", "RSA", "-keysize", "2048",
            "-validity", "10950",
            "-storepass", KEY_PASS, "-keypass", KEY_PASS,
            "-dname", "CN=Guandi Lingqian, OU=Press, O=Guandi Lingqian, L=Quanzhou, ST=Fujian, C=CN",
        ])
        log_print("已生成签名密钥：%s" % KEYSTORE)

    # 10) 签名
    signed = os.path.join(BUILD, "signed.apk")
    run([
        tools["java"], "-jar", tools["apksigner"], "sign",
        "--ks", KEYSTORE, "--ks-key-alias", KEY_ALIAS,
        "--ks-pass", "pass:" + KEY_PASS, "--key-pass", "pass:" + KEY_PASS,
        "--out", signed, aligned,
    ])

    # 11) 校验签名且对齐无误后输出到 dist/
    verify = run([
        tools["java"], "-jar", tools["apksigner"], "verify",
        "--verbose", "--print-certs", signed,
    ])
    log_print("apksigner verify:\n" + verify)
    badging = run([os.path.join(os.path.dirname(tools["aapt2"]), "aapt2" + (".exe" if os.name == "nt" else "")),
                   "dump", "badging", signed])
    for line in badging.splitlines()[:6]:
        log_print("  " + line)

    os.makedirs(DIST, exist_ok=True)
    final_apk = os.path.join(DIST, "%s_v%s.apk" % (APP_NAME, VERSION_NAME))
    shutil.copyfile(signed, final_apk)
    digest = hashlib.sha256(open(final_apk, "rb").read()).hexdigest()
    log_print("产物：%s（%.2f MB）" % (final_apk, os.path.getsize(final_apk) / 1048576.0))
    log_print("SHA-256：%s" % digest)
    return final_apk


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    build_apk(find_toolchain())


if __name__ == "__main__":
    main()
