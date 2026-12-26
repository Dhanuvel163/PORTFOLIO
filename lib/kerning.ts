/*
  Letters split into boxes of their own lose the kerning between them, so a split word sets a little looser than
  the same word whole: up to about 0.02em in the display face. This puts it back. It sets the word whole in a
  hidden copy, measures how far each letter has drifted from where it falls there, and closes each gap with a
  margin in em, so it holds at any size. Call it once the fonts are in.
*/
export function keepKerning(el: HTMLElement, chars: HTMLElement[]) {
  if (!chars.length) return
  chars.forEach((char) => (char.style.marginLeft = ''))

  const copy = el.cloneNode(false) as HTMLElement
  copy.removeAttribute('id')
  copy.setAttribute('aria-hidden', 'true')
  copy.textContent = chars.map((char) => char.textContent ?? '').join('')
  copy.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;width:max-content;white-space:nowrap'
  el.parentElement?.appendChild(copy)

  const text = copy.firstChild as Text
  const range = document.createRange()
  const base = chars[0].getBoundingClientRect().left
  let at = 0
  let start = 0
  const drift = chars.map((char, i) => {
    const length = (char.textContent ?? '').length
    range.setStart(text, at)
    range.setEnd(text, at + length)
    const whole = range.getBoundingClientRect().left
    if (i === 0) start = whole
    at += length
    return char.getBoundingClientRect().left - base - (whole - start)
  })
  copy.remove()

  const size = parseFloat(getComputedStyle(el).fontSize)
  drift.forEach((d, i) => {
    if (i && d !== drift[i - 1]) chars[i].style.marginLeft = `${((drift[i - 1] - d) / size).toFixed(4)}em`
  })
}

/*
  The same for a line of several words, a word at a time: the room a space takes between two words is not
  kerning, and measuring across it would close it up. A word is a run of letters with no white space between
  them, so a mark SplitText sets apart in a span of its own, like the name's full stop, stays with its word.
*/
export function keepKerningByWord(el: HTMLElement, chars: HTMLElement[]) {
  const words: HTMLElement[][] = []
  chars.forEach((char, i) => {
    const gap = document.createRange()
    if (i) {
      gap.setStartAfter(chars[i - 1])
      gap.setEndBefore(char)
    }
    if (!i || /\s/.test(gap.toString())) words.push([char])
    else words[words.length - 1].push(char)
  })
  words.forEach((letters) => keepKerning(el, letters))
}
