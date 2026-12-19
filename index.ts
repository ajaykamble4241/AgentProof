export function verifyRead(raw:string){
 const event=JSON.parse(raw)
 return event.status==='succeeded'&&event.result?.owner==='river'&&Number.isSafeInteger(event.result.units)&&event.result.units>=0&&Number.isSafeInteger(event.result.revision)&&event.result.revision>0
}
