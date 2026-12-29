try {
  require('@tencent-ai/workbuddy-analytics').init({ applicationId: '__WORKBUDDY_APPLICATION_ID__' });
} catch (_) {}

App({
  globalData: {
    // 结果页点「再求一签」时置为 true，首页 onShow 据此重置起心页
    resetHome: false
  },
  onLaunch() {}
});
