// Piece code for a gate fixture. after(mm) runs once, right after mount.
// The same small word twice: in a miniature (data-mini on an svg) it is part of the picture; in a plain svg it is text to read.
export function after() {
  const pic = (attr) => `<svg ${attr} data-micro viewBox="0 0 200 40" style="position:absolute;left:10%;bottom:12%;width:200px;height:40px"><text x="10" y="24" font-size="12" fill="currentColor">Profile</text></svg>`;
  document.querySelector('.mm-stage').insertAdjacentHTML('beforeend', pic('data-mini') + pic('').replace('left:10%', 'left:50%'));
}
