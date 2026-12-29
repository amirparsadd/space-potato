import { chapters, storyAt } from './story.js'
import { celebrate } from './milestone.js'

const get = id => document.getElementById(id)
const log = get('log')
const bar = get('chapter-bar')
const format = value => value.toLocaleString('en-US')
let chapter, completed, batch

function drawLog() {
  const entries = get('entries')
  entries.replaceChildren()
  for (let i=chapter.index; i>=0; i--) {
    const [target,title,body] = chapters[i]
    const entry = document.createElement('li')
    const label = document.createElement('small')
    label.textContent = i ? `Chapter ${i} · ${format(target)} grated` : 'Prologue'
    const heading = document.createElement('h3')
    heading.textContent = title
    const text = document.createElement('p')
    text.textContent = body
    entry.append(label,heading,text)
    entries.append(entry)
  }
  get('replay').hidden = chapter.start < 10000
}

export function updateStory(total, fraction, amount) {
  const current = storyAt(total)
  if (chapter?.index !== current.index) {
    get('chapter-title').textContent = current.title
    get('chapter-body').textContent = current.body
    chapter = current
    if (log.open) drawLog()
  }
  completed = total-current.start
  batch = Math.min(amount,current.remaining)
  bar.max = current.next ? current.next-current.start : 1
  get('remaining').textContent = current.next ?
    `${format(current.remaining)} more ${current.remaining === 1 ? 'potato' : 'potatoes'} to Chapter ${current.index+1}` :
    'Story complete · 5 quadrillion grated'
  updateBar(fraction)
}

export function updateBar(fraction) {
  bar.value = chapter.next ? completed+fraction*batch : 1
}

get('open-log').onclick = () => {
  drawLog()
  log.showModal()
  log.scrollTop = 0
}
get('close-log').onclick = () => log.close()
get('replay').onclick = () => {
  log.close()
  celebrate(true)
}
