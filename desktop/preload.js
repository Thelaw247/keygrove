const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("kgNative", {
  desktop: true,
  // timestamps of key presses and mouse clicks while a Fusion lesson runs (never which key)
  onInput: cb => ipcRenderer.on("kg-input", (_, ev) => cb(ev)),
  hook: on => ipcRenderer.invoke("kg-hook", !!on),
  coach: on => ipcRenderer.invoke("kg-coach", !!on),
  // requests to the Keygrove Bridge add-in running inside Fusion
  bridge: (method, path, body) => ipcRenderer.invoke("kg-bridge", { method, path, body }),
  installAddin: () => ipcRenderer.invoke("kg-install-addin"),
  // C++ course: find or download a compiler, then compile and run code against test inputs
  cppStatus: () => ipcRenderer.invoke("kg-cpp-status"),
  cppInstall: () => ipcRenderer.invoke("kg-cpp-install"),
  cppRun: req => ipcRenderer.invoke("kg-cpp-run", req),
  onCppProgress: cb => { const h = (_, p) => cb(p); ipcRenderer.on("kg-cpp-progress", h); return () => ipcRenderer.removeListener("kg-cpp-progress", h); },
});
