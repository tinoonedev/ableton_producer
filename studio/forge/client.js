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
    draft(key,initial,validate) {
      let current = initial, writable = true
      const warn = text=>{
        const message = document.createElement('div')
        message.setAttribute('role','alert')
        message.style.cssText='position:fixed;bottom:8px;left:8px;background:#511;color:white;padding:12px;z-index:9999'
        message.textContent = text
        document.body.append(message)
        writable = false
      }
      try {
        const value = this.getItem(key)
        if (value!==null) {
          const saved = JSON.parse(value)
          validate(saved)
          current = saved
        }
      } catch {
        warn('Could not restore '+key+'. Autosave disabled. Original draft protected.')
      }
      let previous = JSON.stringify(current)
      return {current, save:state=>{
        if (!writable) return
        const next = JSON.stringify(state)
        if (next===previous) return
        try {
          this.setItem(key,next)
          previous = next
        } catch {
          warn('Autosave stopped for '+key+'. Export edits before reloading.')
        }
      }}
    },
    getItem(key) {
      return request({key})
    },
    setItem(key,value) {
      request({key,value,revision:revisions.get(key)??0})
    }
  }
})()
