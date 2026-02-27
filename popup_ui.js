// popup_ui.js
const container = document.getElementById('container');
const body = document.body;

body.addEventListener('mousemove', (e) => {
  const rect = body.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;
  const rotateX = ((y - centerY) / centerY) * -5; // Max 5deg rotation
  const rotateY = ((x - centerX) / centerX) * 5; // Max 5deg rotation

  container.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
});

body.addEventListener('mouseleave', () => {
  container.style.transform = 'perspective(1000px) rotateX(0) rotateY(0)';
});