(function () {
  const Module = require('module');
  const originalLoad = Module._load;

  class NoopTray {
    constructor() {}
    setToolTip() {}
    setContextMenu() {}
    setImage() {}
    setPressedImage() {}
    setTitle() {}
    setHighlightMode() {}
    displayBalloon() {}
    popUpContextMenu() {}
    getBounds() { return { x: 0, y: 0, width: 0, height: 0 }; }
    on() { return this; }
    once() { return this; }
    removeListener() { return this; }
    removeAllListeners() { return this; }
    destroy() {}
    isDestroyed() { return true; }
  }

  Module._load = function (request, parent, isMain) {
    const result = originalLoad.apply(this, arguments);
    if (request === 'electron' && result && typeof result === 'object') {
      try {
        Object.defineProperty(result, 'Tray', {
          value: NoopTray,
          writable: false,
          configurable: true,
        });
      } catch (e) {
        result.Tray = NoopTray;
      }
    }
    return result;
  };
})();
