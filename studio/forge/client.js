// The offline editors expect synchronous storage. Confirm each write on disk
// before reporting success, and never retry a stale write against a newer tab.
window.forgeStorage = (() => {
  const base = location.pathname.split('/').slice(0,2).join('/')
  const revisions = new Map()
  const connection = new EventSource(base+'/alive')
  window.addEventListener('pagehide',()=>connection.close())
  window.addEventListener('pageshow',event=>{ if(event.persisted) location.reload() })
  function request(data) {
    const xhr = new XMLHttpRequest()
    xhr.open('POST',base+'/data',false)
    xhr.setRequestHeader('Content-Type','application/json')
    xhr.send(JSON.stringify(data))
    if (xhr.status!==200) throw Error(xhr.status===409?'Changed in another tab. Export your edits before reloading.':'Forge storage unavailable')
    const result = JSON.parse(xhr.responseText)
    revisions.set(data.key,result.revision)
    return result.value
  }
  return {
    getItem(key) {
      return request({key})
    },
    setItem(key,value) {
      request({key,value,revision:revisions.get(key)??0})
    }
  }
})()
