const {app,BrowserWindow}=require('electron');
// Keep the old save folder so existing worlds survive the rename
app.setPath('userData',require('path').join(app.getPath('appData'),'Blockhaven'));
app.whenReady().then(()=>{
  const w=new BrowserWindow({width:1280,height:720,autoHideMenuBar:true,title:'Pixeledcraft v0.37'});
  w.loadFile('web/index.html');
});
app.on('window-all-closed',()=>app.quit());
