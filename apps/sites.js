export const sites = {
 dispatch:['RescueMesh',4373,80,'Dispatch desk'],
 river:['River Hall',4374,30,'Receiving space'],
 kitchen:['Orchard Kitchen',4375,80,'Pickup stock'],
 haven:['Haven House',4376,50,'Receiving space'],
 cedar:['Cedar Pantry',4377,20,'Receiving space'],
 van:['Neighbour Van',4378,80,'Vehicle capacity']
}
export const owners=['kitchen','haven','river','cedar','van']
export const domain=typeof window==='undefined'?process.env.RESCUE_DOMAIN||'':document.location.protocol==='https:'?document.location.hostname.split('.').slice(1).join('.'):''
if(domain && !/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(domain))throw Error('Expected a dedicated DNS suffix')
export const host=id=>domain?'https://'+id+'.'+domain:'http://127.0.0.1:'+sites[id][1]

