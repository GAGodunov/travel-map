document.querySelectorAll(".round-button").forEach((button) => {
  const spring = () => ({ at: 0, to: 0, speed: 0 });
  const press = spring(),
    x = spring(),
    y = spring();
  let from = null;

   button.onpointerenter = () => {
     press.to = 0.5; // навели: слегка увеличилась
   };

   button.onpointerdown = (e) => {
     button.setPointerCapture(e.pointerId);
     from = e;
     press.to = 1; // нажали: увеличилась сильнее
   };

   button.onpointermove = (e) => {
     button.style.setProperty("--x", e.offsetX + "px");
     button.style.setProperty("--y", e.offsetY + "px");

     if (from) {
       // тянем зажатой кнопкой
       x.to = 8 * Math.tanh((e.clientX - from.clientX) / 90);
       y.to = 8 * Math.tanh((e.clientY - from.clientY) / 90);
     } else {
       // просто водим мышкой: тянемся от центра к курсору
       x.to = 6 * Math.tanh((e.offsetX - button.offsetWidth / 2) / 25);
       y.to = 6 * Math.tanh((e.offsetY - button.offsetHeight / 2) / 25);
     }
   };

   button.onpointerup = button.onpointercancel = (e) => {
     from = null;
     press.to = e.pointerType === "mouse" ? 0.5 : 0;
     x.to = y.to = 0;
   };

   button.onpointerleave = () => {
     if (from) return; // пока тянем, не сбрасываем
     press.to = x.to = y.to = 0;
   };

  function step(s) {
    s.speed += (s.to - s.at) * 0.005 - s.speed * 0.06;
    s.at += s.speed;
  }

  let time = performance.now();
  function frame(now) {
    for (; time < now; time += 4) [press, x, y].forEach(step);

    const width = button.offsetWidth || 50; // у скрытой кнопки ширина 0
    const grow = 1 + (press.at * 10) / width;
    const long = 1 + ((Math.abs(x.at) - Math.abs(y.at)) * 1.2) / width;

    button.style.translate = `${x.at}px ${y.at}px`;
    button.style.scale = `${grow * long} ${grow / long}`;
    button.style.setProperty("--light", press.at * 0.25);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
});
