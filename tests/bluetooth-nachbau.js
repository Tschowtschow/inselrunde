/* Nachbildung von navigator.bluetooth für die Trainer-Tests. Läuft als klassisches Skript vor allen Skripten der Seite (addInitScript).
   Nach Web Bluetooth: requestDevice mit Filtern und Ausschlüssen, SecurityError für nicht angeforderte Dienste, nach jeder Trennung neue Dienst- und Merkmalobjekte,
   gattserverdisconnected auch bei disconnect(). Wie Chrome/Android: nur eine GATT-Operation je Gerät („GATT operation already in progress“).
   Control Point (FTMS 0x2AD9): Antwort als Indication 0x80, Befehl, Ergebnis; ohne Request Control 0x05.
   Bedient wird sie über self.__bt. */
(()=>{
const uuid=x=>typeof x==='number'?x.toString(16).padStart(8,'0')+'-0000-1000-8000-00805f9b34fb'
  :({heart_rate:uuid(0x180D),cycling_power:uuid(0x1818),fitness_machine:uuid(0x1826),cycling_speed_and_cadence:uuid(0x1816)})[x]||String(x).toLowerCase();
const wait=ms=>new Promise(o=>setTimeout(o,ms)), err=(n,m)=>new DOMException(m,n);
const bytes=a=>new DataView(Uint8Array.from(a).buffer);
const devices=[], bt=self.__bt={devices,choose:null,requests:[],writes:[],errors:[],available:true};
class Char extends EventTarget{
  constructor(dev,id){super();this.dev=dev;this.uuid=id;this.value=null;this.notifying=false;this.listeners=0;this.properties={write:true,writeWithoutResponse:true,notify:true,indicate:true}}
  addEventListener(t,f,o){if(t==='characteristicvaluechanged')this.listeners++;super.addEventListener(t,f,o)}
  async startNotifications(){await this.dev.op('startNotifications '+this.uuid.slice(4,8),this.dev.opt.notifyDelay??15);this.notifying=true;return this}
  async stopNotifications(){this.notifying=false;return this}
  emit(data){if(!this.notifying)return false;this.value=bytes(data);this.dispatchEvent(new Event('characteristicvaluechanged'));return true}
  async write(v){
    const b=[...new Uint8Array(v.buffer||v,v.byteOffset||0,v.byteLength)],d=this.dev,id=this.uuid.slice(4,8);
    await d.op('write '+id,d.opt.writeDelay??30);
    bt.writes.push({dev:d.name,char:id,b,t:performance.now()});
    if(d.opt.failWrites>0){d.opt.failWrites--;throw err('NetworkError','GATT operation failed for unknown reason.')}
    if(this.uuid===uuid(0x2AD9))d.control(this,b);
  }
  writeValueWithResponse(v){return this.write(v)}
  writeValueWithoutResponse(v){return this.write(v)}
}
class Device extends EventTarget{
  constructor(o){super();this.id=o.name;this.name=o.name;this.opt=o;this.layout=o.services;this.adv=(o.advertise||Object.keys(o.services)).map(x=>uuid(isNaN(x)?x:+x));
    this.allowed=new Set();this.chars=new Map();this.busy=null;this.gen=0;this.connects=0;this.controlled=false;
    const d=this;this.gatt={connected:false,device:this,
      async connect(){const g=d.gen;if(d.opt.hang)await new Promise(()=>{});await wait(d.opt.connectDelay??20);if(g!==d.gen)throw err('AbortError','Connection attempt aborted.');
        if(d.opt.gone||d.opt.failConnect>0){if(d.opt.failConnect>0)d.opt.failConnect--;throw err('NetworkError','Connection attempt failed.')}
        this.connected=true;d.connects++;return this},
      disconnect(){d.gen++;if(!this.connected)return;this.connected=false;d.chars.clear();d.busy=null;d.controlled=false;d.dispatchEvent(new Event('gattserverdisconnected'))},
      async getPrimaryService(x){const id=uuid(x);if(!this.connected)throw err('NetworkError','GATT Server is disconnected. Cannot retrieve services.');
        if(!d.allowed.has(id))throw err('SecurityError','Origin is not allowed to access the service.');await wait(d.opt.serviceDelay??10);
        const key=Object.keys(d.layout).find(k=>uuid(isNaN(k)?k:+k)===id);if(!key)throw err('NotFoundError','No Services matching UUID '+id+' found in Device.');
        const gen=d.gen;return{uuid:id,device:d,async getCharacteristic(y){const c=uuid(y);if(gen!==d.gen||!d.gatt.connected)throw err('InvalidStateError','Service is no longer valid.');
          if(!d.layout[key].some(z=>uuid(z)===c))throw err('NotFoundError','No Characteristics matching UUID '+c+' found in Service.');
          await wait(d.opt.charDelay??5);if(!d.chars.has(c))d.chars.set(c,new Char(d,c));return d.chars.get(c)}}}};
  }
  async op(what,ms){if(!this.gatt.connected)throw err('NetworkError','GATT Server is disconnected.');
    if(this.busy){bt.errors.push(this.name+': '+what+' während '+this.busy);throw err('NetworkError','GATT operation already in progress.')}
    const g=this.gen;this.busy=what;await wait(ms);if(g!==this.gen)throw err('NetworkError','GATT Server is disconnected.');this.busy=null}
  control(c,[op,...p]){ // Fitness Machine Control Point
    let res=1;const o=this.opt;
    if(op===0){if(o.refuseControl)res=5;else this.controlled=true}
    else if(!this.controlled)res=5;
    if(res===1&&o.results?.[op]!==undefined)res=o.results[op];
    if(!o.mute)setTimeout(()=>c.emit([0x80,op,res]),o.answerDelay??15);
  }
  emit(char,data){return this.chars.get(uuid(char))?.emit(data)??false}
  drop(){this.gatt.disconnect()}
}
bt.add=o=>{const d=new Device(o);devices.push(d);return d.name};
bt.get=n=>devices.find(d=>d.name===n);
bt.setAvailable=v=>{bt.available=v;api.dispatchEvent(Object.assign(new Event('availabilitychanged'),{value:v}))};
const api=new EventTarget();
api.getAvailability=async()=>bt.available;
api.requestDevice=async o=>{
  bt.requests.push(o);await wait(10);
  if(!bt.available)throw err('NotFoundError','Bluetooth adapter not available.');
  if(!o.acceptAllDevices&&!o.filters?.length)throw new TypeError('filters fehlt');
  const hit=(d,f)=>(!f.services||f.services.every(s=>d.adv.includes(uuid(s))))&&(!f.namePrefix||d.name.startsWith(f.namePrefix));
  const list=devices.filter(d=>o.acceptAllDevices||o.filters.some(f=>hit(d,f))&&!(o.exclusionFilters||[]).some(f=>hit(d,f)));
  bt.last=list.map(d=>d.name);const want=bt.choose;
  if(want==='SecurityError')throw err('SecurityError','Must be handling a user gesture to show a permission request.');
  const d=list.find(d=>d.name===want);if(!d)throw err('NotFoundError','User cancelled the requestDevice() chooser.');
  for(const s of[...(o.filters||[]).flatMap(f=>f.services||[]),...(o.optionalServices||[])])d.allowed.add(uuid(s));
  return d;
};
if(!self.__ohneBluetooth)Object.defineProperty(navigator,'bluetooth',{value:api,configurable:true});
else Object.defineProperty(navigator,'bluetooth',{value:undefined,configurable:true});
})();
