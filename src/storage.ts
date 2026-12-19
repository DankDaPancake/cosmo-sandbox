import type { Snapshot } from './simulation/saves'

export interface Entry { id:number; name:string; state:Snapshot }

function store<T>(mode: IDBTransactionMode, action:(s:IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve,reject) => {
    const open = indexedDB.open('cosmo-sandbox',1)
    open.onupgradeneeded = () => open.result.createObjectStore('systems',{keyPath:'id',autoIncrement:true})
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('systems',mode)
        const request = action(tx.objectStore('systems'))
        tx.oncomplete = () => resolve(request.result)
        tx.onabort = () => reject(tx.error)
      } catch (error) { reject(error) }
      finally { db.close() }
    }
  })
}

export const listSystems = () => store<Entry[]>('readonly',s => s.getAll())
export const saveSystem = (name:string,state:Snapshot) => store('readwrite',s => s.add({name,state}))
export const deleteSystem = (id:number) => store('readwrite',s => s.delete(id))
