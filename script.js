document.documentElement.classList.add("js")
const store=window.STORE||{},CUSTOM_FEE=store.customFee||0,$=selector=>document.querySelector(selector),$$=selector=>[...document.querySelectorAll(selector)],reducedMotion=matchMedia("(prefers-reduced-motion:reduce)").matches,isMobile=()=>matchMedia("(max-width:700px)").matches,pesoFormat=new Intl.NumberFormat("en-PH"),peso=amount=>"₱"+pesoFormat.format(amount),findProduct=id=>PRODUCTS.find(product=>product.id==id),saleOn="undefined"!=typeof CHRISTMAS_SALE&&CHRISTMAS_SALE.active,priceHTML=(product,extra=0)=>product.onSale?`<s class="was">${peso(product.regularPrice+extra)}</s> ${peso(product.price+extra)}`:peso(product.price+extra),saleBadgeHTML=product=>product.onSale?`<span class="sale-badge">−${CHRISTMAS_SALE.percent}%</span>`:""
function vibrate(ms=8){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}function loadSaved(name,fallback){try{
return JSON.parse(localStorage.getItem(name)||fallback)}catch(e){return JSON.parse(fallback)}}function writeSaved(name,value){try{
localStorage.setItem(name,JSON.stringify(value))}catch(e){}}function stockOf(id,size){const row=store.stock&&store.stock[id]
return row&&size in row?+row[size]:null}const project=(velocity,decay=.998)=>velocity/1e3*decay/(1-decay),activeSprings=new Set
let lastFrameTime=0,loopRunning=!1
class Spring{constructor(value=0,{stiffness:stiffness=170,damping:damping=1}={}){this.value=value,this.velocity=0,this.goal=value,
this.damping=damping,this.awake=!1,this.onUpdate=()=>{},this.setStiffness(stiffness)}setStiffness(stiffness){
this.stiffness=stiffness,this.friction=2*this.damping*Math.sqrt(stiffness)}freeze(){this.stiffness=0,this.friction=0,
this.velocity=0}get target(){return this.goal}set target(goal){this.goal=goal,this.wake()}wake(){this.awake||(this.awake=!0,
activeSprings.add(this),loopRunning||(loopRunning=!0,lastFrameTime=performance.now(),requestAnimationFrame(animationLoop)))}
step(seconds){const pull=-this.stiffness*(this.value-this.goal)-this.friction*this.velocity
this.velocity+=pull*seconds,this.value+=this.velocity*seconds,Math.abs(this.value-this.goal)<5e-4&&Math.abs(this.velocity)<.005&&(this.value=this.goal,
this.velocity=0,this.awake=!1,activeSprings.delete(this)),this.onUpdate(this.value)}}function animationLoop(now){
const seconds=Math.min((now-lastFrameTime)/1e3||0,.032)
lastFrameTime=now,activeSprings.forEach(spring=>spring.step(seconds)),activeSprings.size?requestAnimationFrame(animationLoop):loopRunning=!1
}if(saleOn){
const[ey,em,ed]=CHRISTMAS_SALE.end.split("-").map(Number),endDate=new Date(ey,em-1,ed),daysLeft=Math.max(0,Math.ceil((new Date(ey,em-1,ed+1)-new Date)/864e5)),endText=endDate.toLocaleDateString("en-PH",{
month:"long",day:"numeric"})
$("#xmasText").innerHTML=`<b>${CHRISTMAS_SALE.title}: ${CHRISTMAS_SALE.percent}% off everything.</b> `+(daysLeft<=1?"Last day!":`Ends ${endText} · ${daysLeft} days left.`),
$("#xmasBar").hidden=!1}addEventListener("scroll",()=>$("#nav").classList.toggle("s",scrollY>20),{passive:!0})
const heroStage=$("#stage"),heroLayers=[]
reducedMotion||$$("#stage [data-d]").forEach(element=>{const strength=+element.dataset.d,x=new Spring(0,{stiffness:90
}),y=new Spring(0,{stiffness:90}),move=()=>element.style.transform=`translate3d(${x.value}px,${y.value}px,0)`
x.onUpdate=move,y.onUpdate=move,heroLayers.push({x:x,y:y,strength:strength})}),heroStage.addEventListener("pointermove",event=>{
const box=heroStage.getBoundingClientRect(),fromCenterX=(event.clientX-box.left)/box.width-.5,fromCenterY=(event.clientY-box.top)/box.height-.5
heroLayers.forEach(layer=>{layer.x.target=fromCenterX*layer.strength,layer.y.target=fromCenterY*layer.strength})}),
heroStage.addEventListener("pointerleave",()=>{heroLayers.forEach(layer=>{layer.x.target=0,layer.y.target=0})})
const revealObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{
entry.isIntersecting&&(entry.target.classList.add("in"),revealObserver.unobserve(entry.target))})},{threshold:.15})
$$(".rv").forEach(element=>revealObserver.observe(element))
const fitPhotos=$$("#fitGal img")
$$(".step").forEach((step,index)=>{step.onclick=()=>{$$(".step").forEach(other=>other.classList.toggle("on",other===step)),
fitPhotos.forEach((photo,i)=>photo.classList.toggle("on",i===index))}})
const pickedSize={}
let wishlist=loadSaved("vox-wish","[]"),cart=loadSaved("vox-cart","{}")
{const upgraded={}
for(const[key,quantity]of Object.entries(cart)){const fixedKey=key.includes("|")?key:key+"|M"
upgraded[fixedKey]=(upgraded[fixedKey]||0)+quantity}cart=upgraded}const popup=$("#pd"),popupState={id:0,printOn:!1,
placement:"Chest",inkIndex:0},PRINT_INKS=[["White","#ffffff"],["Steel","#8e949c"],["Black","#0a0a0a"]]
function describePrint(printCode){const[placement,ink,text]=printCode.split("~")
return`${placement} print “${text}” · ${ink}`}const toast=$("#toast")
let toastTimer
function hideToast(){toast.classList.remove("on")}function say(message,action){if(toast.textContent=message,action){
const button=document.createElement("button")
button.type="button",button.textContent=action.label,button.onclick=()=>{action.fn(),hideToast()},toast.append(button)}
toast.classList.add("on"),clearTimeout(toastTimer),toastTimer=setTimeout(hideToast,action?5e3:1800)}
const HEART_ICON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8.4 3 5 6.4 5c2 0 3.5 1.1 4.3 2.4h2.6C14.1 6.1 15.6 5 17.6 5 21 5 23 8.4 21.5 11.8 19.5 16.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',SAVED_FILTER="__saved"
function sizeButtonsHTML(product){return product.sizes.map(size=>{
const selected=pickedSize[product.id]===size,soldOut=0===stockOf(product.id,size)
return`<button type="button" role="radio" aria-checked="${selected}" class="${selected?"on":""}${soldOut?" out":""}" data-s="${size}"${soldOut?` disabled aria-label="${size}, sold out"`:""}>${size}</button>`
}).join("")}function cardHTML(product,index){
return`<article class="card" data-id="${product.id}" data-cat="${product.category}" style="--c:#181818;--i:${index}" tabindex="0">\n    <div class="ph">\n      <img${product.rim?' class="rim"':""} src="${product.image}" alt="${product.name}" loading="lazy" decoding="async" width="560" height="560">\n      <span class="pill">${product.category}</span>\n      ${saleBadgeHTML(product)}\n      <div class="product-note"><b>${product.brand}</b><span>${product.category}</span></div>\n      <button type="button" class="wish" data-id="${product.id}" aria-pressed="false" aria-label="Save ${product.name}">${HEART_ICON}</button>\n    </div>\n    <div class="in">\n      <div>\n        <h3>${product.name}</h3>\n        <small>${product.description}</small>\n        <div class="sizes" role="radiogroup" aria-label="Size for ${product.name}" data-id="${product.id}">${sizeButtonsHTML(product)}</div>\n        <div class="price">${priceHTML(product)}</div>\n      </div>\n      <button class="add" data-id="${product.id}" aria-label="Add ${product.name} to bag">+</button>\n    </div>\n  </article>`
}const grid=$("#grid")
grid.innerHTML=PRODUCTS.map(cardHTML).join("")
const cards=$$("#grid .card"),categories=["All",...new Set(PRODUCTS.map(product=>product.category))]
let activeCategory="All",searchText="",sortOrder=""
function showProducts(){const query=searchText.trim().toLowerCase(),visible=cards.filter(card=>{
const product=findProduct(card.dataset.id),inCategory="All"===activeCategory||("__saved"===activeCategory?wishlist.includes(product.id):product.category===activeCategory),matchesSearch=!query||(product.name+" "+product.description+" "+product.category).toLowerCase().includes(query)
return inCategory&&matchesSearch
}),priceOf=card=>findProduct(card.dataset.id).price,positionOf=card=>PRODUCTS.findIndex(product=>product.id==card.dataset.id)
visible.sort((a,b)=>"lo"===sortOrder?priceOf(a)-priceOf(b)||positionOf(a)-positionOf(b):"hi"===sortOrder&&priceOf(b)-priceOf(a)||positionOf(a)-positionOf(b)),
cards.forEach(card=>{card.hidden=!visible.includes(card),card.classList.remove("pop")}),visible.forEach((card,index)=>{
grid.append(card),card.style.setProperty("--i",index),card.offsetWidth,card.classList.add("pop")})
const message=$("#none")
message.hidden=visible.length>0,message.textContent="__saved"!==activeCategory||wishlist.length?"No pieces match that. Try another word, or clear the search.":"Nothing saved yet. Tap Save on anything you like and it will show up here."
}function addTilt(card){const tiltX=new Spring(0,{stiffness:140}),tiltY=new Spring(0,{stiffness:140
}),apply=()=>card.style.transform=`perspective(900px) rotateX(${tiltX.value}deg) rotateY(${tiltY.value}deg)`
tiltX.onUpdate=apply,tiltY.onUpdate=apply,card.addEventListener("pointermove",event=>{if("touch"===event.pointerType)return
const box=card.getBoundingClientRect()
tiltY.target=10*((event.clientX-box.left)/box.width-.5),tiltX.target=10*-((event.clientY-box.top)/box.height-.5)}),
card.addEventListener("pointerleave",()=>{tiltX.target=0,tiltY.target=0})}function updateSavedUI(){
if($$(".wish").forEach(button=>{const saved=wishlist.includes(+button.dataset.id)
button.setAttribute("aria-pressed",saved),button.classList.toggle("on",saved)}),
$("#savedChip").textContent=wishlist.length?`Saved (${wishlist.length})`:"Saved",popupState.id){
const saved=wishlist.includes(popupState.id),button=$("#pdWish")
button.setAttribute("aria-pressed",saved),button.textContent=saved?"Saved":"Save",button.classList.toggle("on",saved)}}
function toggleWish(id){const position=wishlist.indexOf(id),justSaved=position<0
justSaved?wishlist.push(id):wishlist.splice(position,1),writeSaved("vox-wish",wishlist)
const name=findProduct(id).name
say(justSaved?name+" saved":name+" removed from saved"),updateSavedUI(),"__saved"===activeCategory&&showProducts()}
$("#chips").innerHTML=categories.map(name=>`<button class="chip${"All"===name?" on":""}" data-c="${name}">${name}</button>`).join("")+'<button class="chip" data-c="__saved" id="savedChip">Saved</button>',
$("#chips").onclick=event=>{const chip=event.target.closest(".chip")
chip&&($$("#chips .chip").forEach(other=>other.classList.toggle("on",other===chip)),activeCategory=chip.dataset.c,showProducts())
},$("#q").addEventListener("input",event=>{searchText=event.target.value,showProducts()}),
$("#sort").addEventListener("change",event=>{sortOrder=event.target.value,showProducts()}),grid.addEventListener("click",event=>{
const card=event.target.closest(".card")
if(!card)return
const id=+card.dataset.id
return event.target.closest(".wish")?toggleWish(id):event.target.closest(".add")?addToBag(id,pickedSize[id]):void(event.target.closest(".sizes")||openProduct(id))
}),grid.addEventListener("keydown",event=>{
"Enter"!==event.key&&" "!==event.key||!event.target.classList.contains("card")||(event.preventDefault(),
openProduct(+event.target.dataset.id))
}),!reducedMotion&&matchMedia("(hover:hover) and (pointer:fine)").matches&&cards.forEach(addTilt)
const cartButton=$("#cartBtn")
let currentBundleDiscount=0,currentSaleSaving=0
const cartKeys=()=>Object.keys(cart).filter(key=>findProduct(key.split("|")[0]))
function quantityInBag(id,size){
return Object.keys(cart).filter(key=>key===id+"|"+size||key.startsWith(id+"|"+size+"|")).reduce((sum,key)=>sum+cart[key],0)}
function bundleDiscount(keys){const percent=+store.bundlePercent||0
if(!percent)return 0
const tees=[],bottoms=[]
keys.forEach(key=>{const[id,,print]=key.split("|"),product=findProduct(id),unitPrice=product.price+(print?CUSTOM_FEE:0)
for(let i=0;i<cart[key];i++)("Bottoms"===product.category?bottoms:tees).push(unitPrice)})
const pairs=Math.min(tees.length,bottoms.length)
if(!pairs)return 0
tees.sort((a,b)=>a-b),bottoms.sort((a,b)=>a-b)
const pairedTotal=[...tees.slice(0,pairs),...bottoms.slice(0,pairs)].reduce((sum,price)=>sum+price,0)
return Math.round(pairedTotal*percent/100)}function bagLineHTML(key){const[id,size,print]=key.split("|"),product=findProduct(id)
return product.price,`<div class="li">\n    <img src="${product.image}" alt="">\n    <div>\n      <b>${product.name}</b><br><small>Size ${size}</small> · <span style="color:var(--acc)">${priceHTML(product,print?CUSTOM_FEE:0)}</span>\n      ${print?`<small class="cu">${describePrint(print)}</small>`:""}\n    </div>\n    <div class="qty"><button aria-label="Fewer" data-m="${key}">−</button>${cart[key]}<button aria-label="More" data-a="${key}">+</button></div>\n  </div>`
}function drawCart(){const keys=cartKeys()
let itemCount=0,total=0,saleSaving=0
keys.forEach(key=>{const[id,,print]=key.split("|"),product=findProduct(id)
itemCount+=cart[key],total+=cart[key]*(product.price+(print?CUSTOM_FEE:0)),product.onSale&&(saleSaving+=cart[key]*(product.regularPrice-product.price))
}),
currentSaleSaving=saleSaving,$("#list").innerHTML=keys.length?keys.map(bagLineHTML).join(""):'<div class="empty">Your bag is empty.<br>Go build a fit.</div>',
currentBundleDiscount=bundleDiscount(keys),total-=currentBundleDiscount,$("#saleRow").hidden=!saleSaving,
$("#saleAmt").textContent="−"+peso(saleSaving),$("#bundleRow").hidden=!currentBundleDiscount,
$("#bundleAmt").textContent="−"+peso(currentBundleDiscount),$("#count").textContent=itemCount,$("#total").textContent=peso(total),
writeSaved("vox-cart",cart)}const bagBounce=new Spring(1,{stiffness:400,damping:.7})
function addToBag(id,size,printCode){const product=findProduct(id)
if(!size)return $$(`.sizes[data-id="${id}"]`).forEach(row=>{row.classList.remove("need"),row.offsetWidth,row.classList.add("need")
}),say("Pick a size for "+product.name),vibrate(14),!1
const stock=stockOf(id,size)
if(null!==stock&&quantityInBag(id,size)>=stock)return say(0===stock?`${product.name} in ${size} is sold out`:`Only ${stock} of ${product.name} in ${size} available`),
vibrate(14),!1
const key=id+"|"+size+(printCode?"|"+printCode:"")
return cart[key]=(cart[key]||0)+1,drawCart(),bagBounce.value=1.18,bagBounce.target=1,vibrate(),
say(`${product.name} (${size})${printCode?" with your print":""} added to bag`),!0}
bagBounce.onUpdate=scale=>cartButton.style.transform="scale("+scale+")",$("#list").onclick=event=>{
const button=event.target.closest("button")
if(button){if(button.dataset.a){const key=button.dataset.a,[id,size]=key.split("|"),stock=stockOf(+id,size)
if(null!==stock&&quantityInBag(id,size)>=stock)return void say("Only "+stock+" available in "+size)
cart[key]++}if(button.dataset.m){const key=button.dataset.m
if(cart[key]--,cart[key]<=0){delete cart[key],drawCart()
const[id,size]=key.split("|")
return void say(`${findProduct(id).name} (${size}) removed`,{label:"Undo",fn:()=>{cart[key]=1,drawCart()}})}}drawCart()}},
document.addEventListener("click",event=>{const button=event.target.closest(".sizes button")
if(!button)return
const id=+button.parentElement.dataset.id
pickedSize[id]=button.dataset.s,$$(`.sizes[data-id="${id}"]`).forEach(row=>{row.classList.remove("need"),
[...row.children].forEach(sizeButton=>{const selected=sizeButton.dataset.s===pickedSize[id]
sizeButton.classList.toggle("on",selected),sizeButton.setAttribute("aria-checked",selected)})}),
button.closest("#pdSizes")&&(updatePopupStock(),highlightChartRow())})
const drawer=$("#drawer"),scrim=$("#scrim"),drawerSpring=new Spring(1,{stiffness:200})
let drawerDrag=null
function setDrawerOpen(open){scrim.classList.toggle("on",open),drawerSpring.target=open?0:1.1,
reducedMotion&&(drawerSpring.value=drawerSpring.target,drawerSpring.onUpdate(drawerSpring.value))}function endDrawerDrag(){
const drag=drawerDrag
if(drawerDrag=null,!drag||!drag.dragging)return
const landing=drawerSpring.value+project(drag.velocity*drag.size,.995)/drag.size
drawerSpring.setStiffness(200),drawerSpring.velocity=drag.velocity,setDrawerOpen(landing<.4)}drawerSpring.onUpdate=position=>{
const amount=Math.min(Math.max(position,0),1)
drawer.style.visibility=position>1.03?"hidden":"visible",drawer.style.opacity=String(1-.5*amount),
drawer.style.backdropFilter=drawer.style.webkitBackdropFilter=`blur(${Math.round(24*(1-.6*amount))}px) saturate(170%)`,
scrim.style.opacity=String(1-amount),
drawer.style.transform=isMobile()?`translateY(${position*(drawer.offsetHeight+20)}px)`:`translateX(${position*(drawer.offsetWidth+20)}px)`
},cartButton.onclick=()=>setDrawerOpen(!0),$("#close").onclick=scrim.onclick=()=>setDrawerOpen(!1),
addEventListener("keydown",event=>{"Escape"===event.key&&setDrawerOpen(!1)}),drawer.addEventListener("pointerdown",event=>{
if(event.target.closest("button,.li,input"))return
const vertical=isMobile(),start=vertical?event.clientY:event.clientX
drawerDrag={vertical:vertical,start:start,lastPoint:start,lastTime:performance.now(),
size:vertical?drawer.offsetHeight:drawer.offsetWidth,startPosition:drawerSpring.value,velocity:0,dragging:!1,
pointerId:event.pointerId}}),drawer.addEventListener("pointermove",event=>{const drag=drawerDrag
if(!drag)return
const point=drag.vertical?event.clientY:event.clientX,now=performance.now()
if(!drag.dragging){if(Math.abs(point-drag.start)<10)return
drag.dragging=!0,drag.start=point,drag.lastPoint=point,drag.lastTime=now,drawer.setPointerCapture(drag.pointerId),
drawerSpring.freeze(),drag.startPosition=drawerSpring.value}
drag.velocity=(point-drag.lastPoint)/Math.max(now-drag.lastTime,1)*1e3/drag.size,drag.lastPoint=point,drag.lastTime=now
const raw=drag.startPosition+(point-drag.start)/drag.size
drawerSpring.value=raw<0?-rubberBand(-raw*drag.size,drag.size)/drag.size:raw,drawerSpring.target=drawerSpring.value,
drawerSpring.onUpdate(drawerSpring.value)}),drawer.addEventListener("pointerup",endDrawerDrag),
drawer.addEventListener("pointercancel",endDrawerDrag),drawerSpring.value=1.1,drawerSpring.target=1.1,drawerSpring.onUpdate(1.1),
drawCart()
const checkoutModal=$("#checkoutModal"),paymentRadios=$$('input[name="payment"]'),checkoutMessage=text=>$("#checkoutMessage").textContent=text
function closeCheckout(){checkoutModal.classList.remove("open"),checkoutModal.setAttribute("aria-hidden","true")}
function updatePaymentFields(){const method=paymentRadios.find(radio=>radio.checked)?.value
$("#cardFields").hidden="card"!==method,$("#gcashFields").hidden="gcash"!==method,
["cardName","cardNumber","cardExpiry","cardCvv"].forEach(id=>$("#"+id).required="card"===method),
$("#gcashNumber").required="gcash"===method}function buildOrder(){const items=cartKeys().map(key=>{
const[id,size,print]=key.split("|"),product=findProduct(id)
return{id:product.id,name:product.name,size:size,qty:cart[key],unitPrice:product.price+(print?CUSTOM_FEE:0),
print:print?describePrint(print):null}
}),method=paymentRadios.find(radio=>radio.checked)?.value,subtotal=items.reduce((sum,item)=>sum+item.qty*item.unitPrice,0)
return{customer:$("#customerName").value.trim(),address:$("#customerAddress").value.trim(),payment:{cod:"Cash on delivery",
card:"Card (demo)",gcash:"GCash (demo)"}[method],items:items,saleSaving:currentSaleSaving,
saleName:currentSaleSaving?CHRISTMAS_SALE.title:null,bundleSaving:currentBundleDiscount,total:subtotal-currentBundleDiscount,
placedAt:(new Date).toISOString()}}function orderAsText(order){
return["VOX Clothing order",...order.items.map(item=>`${item.qty} x ${item.name} (${item.size})${item.print?", "+item.print:""}: ${peso(item.unitPrice*item.qty)}`),order.saleSaving?`${order.saleName} (${CHRISTMAS_SALE.percent}% off) already applied: you save ${peso(order.saleSaving)}`:"",order.bundleSaving?"Bundle saving: -"+peso(order.bundleSaving):"","Total: "+peso(order.total),"Name: "+order.customer,"Address: "+order.address,"Payment: "+order.payment].filter(Boolean).join("\n")
}function finishOrder(message){checkoutMessage(message),cart={},drawCart(),setTimeout(()=>{closeCheckout(),checkoutMessage("")
},2800)}async function copyText(text){try{return await navigator.clipboard.writeText(text),!0}catch(error){
const box=document.createElement("textarea")
box.value=text,box.style.position="fixed",box.style.opacity="0",document.body.append(box),box.select()
let copied=!1
try{copied=document.execCommand("copy")}catch(e){}return box.remove(),copied}}$("#checkout").onclick=()=>{
if(!Object.keys(cart).length)return $("#checkout").textContent="Add something first",
void setTimeout(()=>$("#checkout").textContent="Checkout",1500)
$("#checkoutTotal").textContent=$("#total").textContent,checkoutModal.classList.add("open"),
checkoutModal.setAttribute("aria-hidden","false")},$("#checkoutClose").onclick=closeCheckout,
checkoutModal.addEventListener("click",event=>{event.target===checkoutModal&&closeCheckout()}),
paymentRadios.forEach(radio=>radio.addEventListener("change",updatePaymentFields)),updatePaymentFields(),
$("#cardNumber").addEventListener("input",event=>{
event.target.value=event.target.value.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim()}),
$("#cardExpiry").addEventListener("input",event=>{let digits=event.target.value.replace(/\D/g,"").slice(0,4)
digits.length>2&&(digits=digits.slice(0,2)+"/"+digits.slice(2)),event.target.value=digits}),
$("#cardCvv").addEventListener("input",event=>{event.target.value=event.target.value.replace(/\D/g,"").slice(0,4)}),
store.orderEndpoint&&($$(".demo-pay,.demo-note").forEach(element=>element.hidden=!0),
paymentRadios.find(radio=>"cod"===radio.value).checked=!0,updatePaymentFields(),$("#placeOrder").textContent="Place order",
$("#checkoutModal .tag").textContent="Checkout"),$("#checkoutForm").addEventListener("submit",async event=>{event.preventDefault()
const order=buildOrder()
if(store.orderEndpoint){const button=$("#placeOrder")
button.disabled=!0,checkoutMessage("Sending your order…")
try{const response=await fetch(store.orderEndpoint,{method:"POST",headers:{"Content-Type":"application/json",
Accept:"application/json"},body:JSON.stringify(order)})
if(!response.ok)throw new Error(response.status)
finishOrder("Order sent. We’ll message you to confirm.")}catch(error){
checkoutMessage("We couldn’t send your order. Try again, or use Send order via Messenger.")}finally{button.disabled=!1}return}
finishOrder("Cash on delivery"===order.payment?"Demo only: nothing was sent. Use Send order via Messenger to really place it.":"Demo order placed with "+order.payment.replace(" (demo)","")+" selected. No payment was processed and nothing was sent.")
}),$("#msgOrder").addEventListener("click",async()=>{const nameField=$("#customerName"),addressField=$("#customerAddress")
if(!nameField.value.trim()||!addressField.value.trim())return checkoutMessage("Add your name and delivery address first."),
void(nameField.value.trim()?addressField:nameField).focus()
const text=orderAsText(buildOrder()),copied=await copyText(text)
checkoutMessage(copied?"Order copied. Paste it into our Messenger chat to place it.":"Couldn’t copy automatically. Your order text is below, copy it into Messenger:\n"+text),
window.open(store.messengerUrl||"https://www.facebook.com","_blank","noopener")})
const carousel=$("#cf"),COUNT=PRODUCTS.length,CAROUSEL_STIFFNESS=110
carousel.innerHTML=PRODUCTS.map(product=>`\n  <div class="fc" style="--c:${product.glow}">\n    <img${product.rim?' class="rim"':""} src="${product.image}" alt="${product.name}" draggable="false">\n    <div class="lab"><small>${product.brand}</small><b>${product.name}</b></div>\n  </div>`).join(""),
$("#cfd").innerHTML=PRODUCTS.map(()=>"<i></i>").join("")
const slides=$$(".fc"),dots=[...$("#cfd").children],carouselSpring=new Spring(0,{stiffness:110
}),slideWidth=()=>slides[0].offsetWidth,wrappedDistance=(i,x)=>((i-x+COUNT/2)%COUNT+COUNT)%COUNT-COUNT/2
let currentSlide=-1,carouselDrag=null,dragDistance=0,lastActivity=0,glowIndex=0
function showSlideInfo(index){currentSlide=index
const product=PRODUCTS[index],infoBox=$("#fin")
infoBox.classList.add("o")
const glows=$$(".gl")
glowIndex^=1,glows[glowIndex].style.setProperty("--gc",product.glow),glows[glowIndex].classList.add("on"),
glows[1-glowIndex].classList.remove("on"),dots.forEach((dot,i)=>dot.classList.toggle("on",i===index)),
$("#cfc").textContent=String(index+1).padStart(2,"0")+" / "+String(COUNT).padStart(2,"0"),setTimeout(()=>{
$("#fcat").textContent=product.category+" · "+product.brand,$("#fname").textContent=product.name,
$("#fdesc").textContent=product.description
const sizeRow=$("#fsizes")
sizeRow.dataset.id=product.id,sizeRow.setAttribute("aria-label","Size for "+product.name),sizeRow.classList.remove("need"),
sizeRow.innerHTML=sizeButtonsHTML(product),$("#fprice").innerHTML=priceHTML(product),infoBox.classList.remove("o")
},reducedMotion?0:220)}function goBy(step){lastActivity=Date.now(),carouselSpring.setStiffness(110),
carouselSpring.target=Math.round(carouselSpring.target)+step,reducedMotion&&(carouselSpring.value=carouselSpring.target,
carouselSpring.onUpdate(carouselSpring.value))}function endCarouselDrag(){const drag=carouselDrag
if(!drag)return
lastActivity=Date.now()
const clickedIndex=drag.slide?slides.indexOf(drag.slide):-1,wasClick=dragDistance<10
if(wasClick&&clickedIndex>-1&&clickedIndex===currentSlide)return carouselDrag=null,void openProduct(PRODUCTS[clickedIndex].id)
let landingSpot
if(wasClick)landingSpot=Math.round(clickedIndex<0?carouselSpring.value:carouselSpring.value+wrappedDistance(clickedIndex,carouselSpring.value))
else{const flick=Math.max(-4,Math.min(4,drag.velocity))
landingSpot=Math.round(carouselSpring.value+project(flick,.995))}carouselSpring.setStiffness(110),
carouselSpring.velocity=wasClick?0:drag.velocity,carouselSpring.target=landingSpot,carouselDrag=null,
reducedMotion&&(carouselSpring.value=landingSpot,carouselSpring.onUpdate(landingSpot))}carouselSpring.onUpdate=x=>{
const width=slideWidth()
slides.forEach((slide,i)=>{
const distance=wrappedDistance(i,x),away=Math.abs(distance),side=Math.sign(distance),near=Math.min(away,1),shiftX=side*(near*width*.86+Math.max(away-1,0)*width*.34)
slide.style.transform=`translate(-50%,-50%) translateX(${shiftX}px) translateZ(${120*-away}px) rotateY(${side*near*50}deg) scale(${1-.035*Math.min(away,3)})`,
slide.style.opacity=Math.max(0,1-.27*Math.max(away-.2,0)),slide.style.zIndex=100-Math.round(10*away),
slide.style.setProperty("--o",.3*Math.min(away,1)),slide.style.visibility=away>3.4?"hidden":"visible",
slide.style.pointerEvents=away>3.2?"none":"auto"})
const frontIndex=(Math.round(x)%COUNT+COUNT)%COUNT
frontIndex!==currentSlide&&showSlideInfo(frontIndex)},carousel.addEventListener("pointerdown",event=>{
carousel.setPointerCapture(event.pointerId),carouselDrag={startX:event.clientX,lastX:event.clientX,
startValue:carouselSpring.value,lastTime:performance.now(),velocity:0,dragging:!1,slide:event.target.closest(".fc")},
dragDistance=0,carouselSpring.freeze(),carouselSpring.target=carouselSpring.value}),
carousel.addEventListener("pointermove",event=>{const drag=carouselDrag
if(!drag)return
const now=performance.now()
if(dragDistance=Math.max(dragDistance,Math.abs(event.clientX-drag.startX)),!drag.dragging){if(dragDistance<10)return
drag.dragging=!0,drag.startX=event.clientX,drag.lastX=event.clientX,drag.lastTime=now,drag.startValue=carouselSpring.value}
const pixelsPerSlide=.62*slideWidth(),instantVelocity=-(event.clientX-drag.lastX)/pixelsPerSlide/Math.max(now-drag.lastTime,1)*1e3
drag.velocity=.6*drag.velocity+.4*instantVelocity,drag.lastX=event.clientX,drag.lastTime=now,
carouselSpring.value=drag.startValue-(event.clientX-drag.startX)/pixelsPerSlide,carouselSpring.target=carouselSpring.value,
carouselSpring.onUpdate(carouselSpring.value)}),carousel.addEventListener("pointerup",endCarouselDrag),
carousel.addEventListener("pointercancel",endCarouselDrag),carousel.addEventListener("keydown",event=>{
"ArrowRight"===event.key&&goBy(1),"ArrowLeft"===event.key&&goBy(-1)})
let lastWheelTime=0
carousel.addEventListener("wheel",event=>{
Math.abs(event.deltaX)>Math.abs(event.deltaY)&&Math.abs(event.deltaX)>25&&(event.preventDefault(),
Date.now()-lastWheelTime>320&&(lastWheelTime=Date.now(),goBy(Math.sign(event.deltaX))))},{passive:!1}),
$("#cfp").onclick=()=>goBy(-1),$("#cfx").onclick=()=>goBy(1),dots.forEach((dot,i)=>dot.onclick=()=>{lastActivity=Date.now(),
carouselSpring.setStiffness(110),carouselSpring.target=Math.round(carouselSpring.target)+wrappedDistance(i,carouselSpring.target)
}),$("#fadd").onclick=()=>addToBag(PRODUCTS[currentSlide].id,pickedSize[PRODUCTS[currentSlide].id]),
$("#fview").onclick=()=>openProduct(PRODUCTS[currentSlide].id)
let carouselVisible=!0
function updatePopupPrice(){const product=findProduct(popupState.id),fee=popupState.printOn&&CUSTOM_FEE?CUSTOM_FEE:0
$("#pdPrice").innerHTML=priceHTML(product,fee)+(fee?" with print":"")+(product.onSale?` <span class="sale-badge inline">−${CHRISTMAS_SALE.percent}% ${CHRISTMAS_SALE.title}</span>`:"")
}new IntersectionObserver(entries=>carouselVisible=entries[0].isIntersecting).observe(carousel),setInterval(()=>{
const idle=Date.now()-lastActivity>1500,busy=carouselDrag||popup.open||carousel.matches(":hover,:focus-within")
reducedMotion||!carouselVisible||document.hidden||busy||!idle||goBy(1)},2e3),carouselSpring.onUpdate(0)
let popupImages=[]
function showPopupImage(index){const image=popupImages[index],element=$("#pdImg")
element.src=image.src,element.alt=image.alt,element.style.transformOrigin="",element.classList.toggle("rim",!!image.rim),
$("#pdFrame").classList.toggle("photo",image.photo),$("#pdFrame").classList.remove("zoom"),
$$("#pdThumbs button").forEach((button,i)=>{button.classList.toggle("on",i===index),button.setAttribute("aria-pressed",i===index)
})}function setPopupGallery(product){popupImages=[{src:product.image,alt:product.name,photo:!1,rim:!!product.rim}],
product.photo&&popupImages.push({src:product.photo,alt:product.name+", original photo",photo:!0})
const thumbs=$("#pdThumbs")
thumbs.hidden=popupImages.length<2,thumbs.innerHTML=popupImages.length>1?popupImages.map((image,i)=>`<button type="button" data-i="${i}" aria-label="Photo ${i+1} of ${popupImages.length}"><img src="${image.src}" alt="" loading="lazy"></button>`).join(""):"",
showPopupImage(0)}$("#pdThumbs").onclick=event=>{const button=event.target.closest("button")
button&&showPopupImage(+button.dataset.i)}
{const image=$("#pdImg"),frame=$("#pdFrame"),toggleZoom=()=>frame.classList.toggle("zoom")
image.tabIndex=0,image.setAttribute("role","button"),image.addEventListener("click",toggleZoom),
image.addEventListener("keydown",event=>{"Enter"!==event.key&&" "!==event.key||(event.preventDefault(),toggleZoom())}),
image.addEventListener("pointermove",event=>{if(!frame.classList.contains("zoom"))return
const box=image.getBoundingClientRect()
image.style.transformOrigin=(event.clientX-box.left)/box.width*100+"% "+(event.clientY-box.top)/box.height*100+"%"})}
function showPopupColors(product){const group=COLOR_GROUPS.find(g=>g.ids.includes(product.id))
$("#pdColorSec").hidden=!group,group&&($("#pdColorName").textContent=group.names[product.id],
$("#pdColors").innerHTML=group.ids.map(id=>`<button type="button" role="radio" data-id="${id}" aria-label="${group.names[id]}" aria-checked="${id===product.id}" class="${id===product.id?"on":""}" style="background:${group.swatches[id]}"></button>`).join(""))
}function updatePopupStock(){
const product=findProduct(popupState.id),size=pickedSize[product.id],stock=size?stockOf(product.id,size):null,allSoldOut=product.sizes.every(s=>0===stockOf(product.id,s)),lowAt=store.lowStockAt||3
let text=""
allSoldOut?text="Sold out":size&&0===stock?text="Sold out in size "+size:size&&null!==stock&&stock<=lowAt&&(text=`Hurry! Only ${stock} left in size ${size}`)
const line=$("#pdStock")
line.textContent=text,line.hidden=!text,line.classList.toggle("warn",!!text),$("#pdAdd").disabled=allSoldOut}
function showPopupPairs(product){
const isBottom="Bottoms"===product.category,suggestions=PRODUCTS.filter(other=>"Bottoms"===other.category!==isBottom).slice(0,3)
$("#pdPairT").textContent=isBottom?"Pair it with a tee":"Complete the fit",$("#pdBundle").textContent=store.bundlePercent?`Save ${store.bundlePercent}% when your bag has a tee and bottoms`:"",
$("#pdPairs").innerHTML=suggestions.map(other=>`<button type="button" class="pair" data-id="${other.id}"><img src="${other.image}" alt="" loading="lazy"><span>${other.name}</span><small>${peso(other.price)}</small></button>`).join("")
}function highlightChartRow(){const size=pickedSize[popupState.id]
$$("#pdChart tbody tr").forEach(row=>row.classList.toggle("sel",row.firstElementChild.textContent===size))}
function showPopupChartAndDetails(product){
const chart=store.sizeCharts&&store.sizeCharts[product.id]||SIZE_CHARTS[product.chartType],chartBox=$("#pdChartWrap")
if(chartBox.hidden=!1,chartBox.open=!1,chart){
const head="<thead><tr>"+chart.cols.map(col=>`<th>${col}</th>`).join("")+"</tr></thead>",body="<tbody>"+chart.rows.map(row=>`<tr class="${product.sizes.includes(row[0])?"mine":""}">`+row.map(cell=>`<td>${cell}</td>`).join("")+"</tr>").join("")+"</tbody>"
$("#pdChart").innerHTML=head+body,$("#pdChartNote").textContent="function"==typeof chart.note?chart.note(product):chart.note||""
}else $("#pdChart").innerHTML="",
$("#pdChartNote").textContent="We don’t have measurements for this piece yet. Message us and we’ll send them before you order."
highlightChartRow(),$("#pdInfoWrap").hidden=!product.details,product.details&&($("#pdInfo").innerHTML=product.details.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join(""))
}$("#pdColors").onclick=event=>{const button=event.target.closest("button")
if(!button)return
const newId=+button.dataset.id
newId!==popupState.id&&(pickedSize[popupState.id]&&(pickedSize[newId]=pickedSize[popupState.id]),openProduct(newId))},
$("#pdPairs").onclick=event=>{const button=event.target.closest(".pair")
button&&openProduct(+button.dataset.id)
},$("#cuInks").innerHTML=PRINT_INKS.map(([name,colour],i)=>`<button type="button" role="radio" data-i="${i}" aria-label="${name}" aria-checked="${0===i}" class="${0===i?"on":""}" style="background:${colour}"></button>`).join("")
const cleanPrintText=value=>value.replace(/[|~<>&"'`\\]/g,"").replace(/\s+/g," ").trimStart().toUpperCase()
function updatePrintPreview(){const text=cleanPrintText($("#cuText").value),[inkName,inkColour]=PRINT_INKS[popupState.inkIndex]
$("#cuPrevT").textContent=text||"YOUR TEXT",$("#cuPrevT").style.color=inkColour,
$("#cuPrev").style.background=2===popupState.inkIndex?"var(--lift)":"",$("#cuCount").textContent=text.length+" / 12",
$("#cuInkName").textContent=inkName}function openProduct(id){const product=findProduct(id)
Object.assign(popupState,{id:id,printOn:!1,placement:"Chest",inkIndex:0}),setPopupGallery(product),
$("#pdCat").textContent=product.category+" · "+product.brand,$("#pdName").textContent=product.name,
$("#pdDesc").textContent=product.description
const sizeRow=$("#pdSizes")
sizeRow.dataset.id=id,sizeRow.innerHTML=sizeButtonsHTML(product),sizeRow.classList.remove("need"),
$("#pdCustom").hidden="Bottoms"===product.category,$("#cuOn").checked=!1,$("#cuBody").hidden=!0,$("#cuText").value="",
$$("#cuPlace button").forEach(button=>{const selected="Chest"===button.dataset.v
button.classList.toggle("on",selected),button.setAttribute("aria-checked",selected)}),$$("#cuInks button").forEach((button,i)=>{
button.classList.toggle("on",0===i),button.setAttribute("aria-checked",0===i)}),updatePopupPrice(),updatePrintPreview(),
showPopupChartAndDetails(product),showPopupColors(product),updatePopupStock(),showPopupPairs(product),updateSavedUI(),
popup.open||popup.showModal(),popup.scrollTop=0}$("#cuOn").onchange=event=>{popupState.printOn=event.target.checked,
$("#cuBody").hidden=!popupState.printOn,updatePopupPrice(),popupState.printOn&&$("#cuText").focus()},$("#cuText").oninput=event=>{
event.target.value=cleanPrintText(event.target.value),updatePrintPreview()},$("#cuPlace").onclick=event=>{
const button=event.target.closest("button")
button&&(popupState.placement=button.dataset.v,$$("#cuPlace button").forEach(other=>{other.classList.toggle("on",other===button),
other.setAttribute("aria-checked",other===button)}))},$("#cuInks").onclick=event=>{const button=event.target.closest("button")
button&&(popupState.inkIndex=+button.dataset.i,$$("#cuInks button").forEach(other=>{other.classList.toggle("on",other===button),
other.setAttribute("aria-checked",other===button)}),updatePrintPreview())},$("#pdAdd").onclick=()=>{
const product=findProduct(popupState.id)
let printCode=""
if(popupState.printOn){const text=cleanPrintText($("#cuText").value).trim()
if(!text)return say("Type the text for your print"),$("#cuText").focus(),void vibrate(14)
printCode=popupState.placement+"~"+PRINT_INKS[popupState.inkIndex][0]+"~"+text}
addToBag(product.id,pickedSize[product.id],printCode)&&popup.close()},$("#pdWish").onclick=()=>toggleWish(popupState.id),
$("#pdX").onclick=()=>popup.close(),popup.addEventListener("click",event=>{event.target===popup&&popup.close()}),
$("#pdSg").onclick=()=>sizeGuide.showModal(),$("#nl").onsubmit=async event=>{event.preventDefault()
const form=event.target,email=form.querySelector("input").value.trim(),message=$("#nlmsg")
if(store.newsletterEndpoint)try{const response=await fetch(store.newsletterEndpoint,{method:"POST",headers:{
"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({email:email,source:"vox-site",
at:(new Date).toISOString()})})
if(!response.ok)throw new Error(response.status)
message.textContent="Thanks, you’re on the list.",form.reset()}catch(error){
message.textContent="That didn’t go through. Please try again in a moment."
}else location.href="mailto:"+(store.contactEmail||"")+"?subject="+encodeURIComponent("Add me to the VOX drop list")+"&body="+encodeURIComponent("Please add "+email+" to the VOX Clothing list."),
message.textContent="Your email app should open. Send the message and we’ll add you."}

