// Used by PDF.js on browsers that predate the Map insertion methods.
for (const type of [Map,WeakMap]){
  for(const [key,value] of Object.entries({
    getOrInsert(k,v){if(!this.has(k))this.set(k,v);return this.get(k)},
    getOrInsertComputed(k,fn){if(!this.has(k))this.set(k,fn(k));return this.get(k)}
  })) if(!type.prototype[key])Object.defineProperty(type.prototype,key,{value,writable:true,configurable:true});
}
