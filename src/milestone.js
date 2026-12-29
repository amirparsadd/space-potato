const dialog = document.querySelector('#milestone')
const canvas = document.querySelector('#broadcast')
const evidence = document.querySelector('#evidence')
const caption = 'You grated 10,000 potatoes in space. They’re pressing charges.'
const family = '"Space Grotesk Variable", sans-serif'
const headline = 'POTATOES HIRE A LAWYER'
const photo = new Image()
const logo = document.querySelector('.brand img')
let ready

// Use the very same frame for the dialog and the shareable PNG.
function broadcast() {
  const ctx = canvas.getContext('2d')
  function box(x,y,w,h,fill) {
    ctx.fillStyle = fill
    ctx.fillRect(x,y,w,h)
  }
  function text(value,x,y,font,color,width) {
    ctx.fillStyle = color
    ctx.font = font
    ctx.fillText(value,x,y,width)
  }
  const red = '#ee192e'
  const navy = '#08183a'
  box(0,0,1440,1080,navy)
  if (photo.naturalWidth) ctx.drawImage(photo,0,0,1440,810)
  box(42,40,164,64,red)
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.arc(72,72,10,0,2*Math.PI)
  ctx.fill()
  text('LIVE',99,86,'bold 40px Arial','white')
  box(206,40,307,64,'#05132eed')
  text('LOW EARTH ORBIT',227,83,'bold 28px Arial','white')
  ctx.shadowColor = '#000'
  ctx.shadowBlur = 12
  if (logo.naturalWidth) ctx.drawImage(logo,1087,38,72,64)
  text('SPUDNIK',1170,86,'700 48px '+family,'white',226)
  ctx.shadowBlur = 0

  ctx.fillStyle = red
  ctx.beginPath()
  ctx.moveTo(0,712)
  ctx.lineTo(480,712)
  ctx.lineTo(440,800)
  ctx.lineTo(0,800)
  ctx.fill()
  text('BREAKING NEWS',42,773,'italic 900 46px Arial','white',380)
  box(0,800,1440,184,'#fffdfa')
  ctx.textAlign = 'center'
  text(headline,720,945,'146px Anton, sans-serif',navy,1356)
  text(caption,720,1047,'600 46px '+family,'white',1360)
  ctx.textAlign = 'start'
  canvas.toBlob(blob => {
    if (!blob) return
    const file = new File([blob],'spudnik-10000.png',{type:blob.type})
    const share = navigator.canShare?.({files:[file]})
    evidence.disabled = false
    evidence.querySelector('span').textContent = share ? 'Share evidence' : 'Save evidence'
    evidence.onclick = async () => {
      if (share) {
        try {
          await navigator.share({files:[file], text:'I grated 10,000 potatoes in space. Now I need a lawyer. https://amirparsadd.github.io/space-potato/'})
          return
        } catch (error) {
          if (error.name === 'AbortError') return
        }
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href),30000)
    }
  })
}

export function prepareBroadcast() {
  if (ready) return ready
  photo.src = './counsel.webp'
  ready = Promise.allSettled([photo.decode(), document.fonts.load('146px Anton'), document.fonts.load('700 48px '+family)]).then(broadcast)
  return ready
}

export function celebrate(replay = false, total = 10000) {
  document.querySelector('#again span').textContent = replay || total > 10000 ? 'Keep grating' : 'Make it 10,001'
  dialog.showModal()
  prepareBroadcast()
}
document.querySelector('#again').onclick = () => dialog.close()
