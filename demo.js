// The demo: a working copy of the Re-Hub window, built from page elements on
// top of library.js. Everything typed or drawn in it stays in this page.
(function () {
  'use strict';

  const lib = window.rehub, sketch = window.rehubSketch, root = document.documentElement;
  if (!lib || !sketch) return;
  const SVG = 'http://www.w3.org/2000/svg';
  const MAC = /mac|iphone|ipad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
  const MOD = MAC ? 'Cmd ' : 'Ctrl ';
  const NAMES = { note: 'Note', chat: 'Chat', source: 'Source', sketch: 'Sketch' };
  const PLURAL = { note: 'Notes', chat: 'Chats', sketch: 'Sketches', source: 'Sources' };
  const THEMES = [['light', 'Light'], ['dark', 'Dark'], ['ink', 'Ink'], ['paper', 'Paper'], ['dusk', 'Dusk'], ['terminal', 'Terminal']];
  const FONTS = [['sans', 'Inter'], ['serif', 'Lora'], ['mono', 'Cascadia Mono']];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const apps = [];

  // Phosphor icons, MIT, see licenses/phosphor-icons.txt.
  const ICONS = {
    sidebar: 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H80V200H40ZM216,200H96V56H216V200Z',
    asterisk: 'M214.86,180.12a8,8,0,0,1-11,2.74L136,142.13V216a8,8,0,0,1-16,0V142.13L52.12,182.86a8,8,0,1,1-8.23-13.72L112.45,128,43.89,86.86a8,8,0,1,1,8.23-13.72L120,113.87V40a8,8,0,0,1,16,0v73.87l67.88-40.73a8,8,0,1,1,8.23,13.72L143.55,128l68.56,41.14A8,8,0,0,1,214.86,180.12Z',
    updown: 'M181.66,170.34a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-48-48a8,8,0,0,1,11.32-11.32L128,212.69l42.34-42.35A8,8,0,0,1,181.66,170.34Zm-96-84.68L128,43.31l42.34,42.35a8,8,0,0,0,11.32-11.32l-48-48a8,8,0,0,0-11.32,0l-48,48A8,8,0,0,0,85.66,85.66Z',
    down: 'M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z',
    right: 'M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z',
    search: 'M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z',
    plus: 'M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z',
    minus: 'M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z',
    home: 'M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z',
    books: 'M231.65,194.55,198.46,36.75a16,16,0,0,0-19-12.39L132.65,34.42a16.08,16.08,0,0,0-12.3,19l33.19,157.8A16,16,0,0,0,169.16,224a16.25,16.25,0,0,0,3.38-.36l46.81-10.06A16.09,16.09,0,0,0,231.65,194.55ZM136,50.15c0-.06,0-.09,0-.09l46.8-10,3.33,15.87L139.33,66Zm6.62,31.47,46.82-10.05,3.34,15.9L146,97.53Zm6.64,31.57,46.82-10.06,13.3,63.24-46.82,10.06ZM216,197.94l-46.8,10-3.33-15.87L212.67,182,216,197.85C216,197.91,216,197.94,216,197.94ZM104,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V48A16,16,0,0,0,104,32ZM56,48h48V64H56Zm0,32h48v96H56Zm48,128H56V192h48v16Z',
    hash: 'M224,88H175.4l8.47-46.57a8,8,0,0,0-15.74-2.86l-9,49.43H111.4l8.47-46.57a8,8,0,0,0-15.74-2.86L95.14,88H48a8,8,0,0,0,0,16H92.23L83.5,152H32a8,8,0,0,0,0,16H80.6l-8.47,46.57a8,8,0,0,0,6.44,9.3A7.79,7.79,0,0,0,80,224a8,8,0,0,0,7.86-6.57l9-49.43H144.6l-8.47,46.57a8,8,0,0,0,6.44,9.3A7.79,7.79,0,0,0,144,224a8,8,0,0,0,7.86-6.57l9-49.43H208a8,8,0,0,0,0-16H163.77l8.73-48H224a8,8,0,0,0,0-16Zm-76.5,64H99.77l8.73-48h47.73Z',
    pencilLine: 'M227.32,73.37,182.63,28.69a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H216a8,8,0,0,0,0-16H115.32l112-112A16,16,0,0,0,227.32,73.37ZM136,75.31,152.69,92,68,176.69,51.31,160ZM48,208V179.31L76.69,208Zm48-3.31L79.32,188,164,103.31,180.69,120Zm96-96L147.32,64l24-24L216,84.69Z',
    question: 'M192,96c0,28.51-24.47,52.11-56,55.56V160a8,8,0,0,1-16,0V144a8,8,0,0,1,8-8c26.47,0,48-17.94,48-40s-21.53-40-48-40S80,73.94,80,96a8,8,0,0,1-16,0c0-30.88,28.71-56,64-56S192,65.12,192,96Zm-64,96a16,16,0,1,0,16,16A16,16,0,0,0,128,192Z',
    note: 'M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Zm-32-80a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,136Zm0,32a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,168Z',
    chat: 'M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z',
    source: 'M165.66,90.34a8,8,0,0,1,0,11.32l-64,64a8,8,0,0,1-11.32-11.32l64-64A8,8,0,0,1,165.66,90.34ZM215.6,40.4a56,56,0,0,0-79.2,0L106.34,70.45a8,8,0,0,0,11.32,11.32l30.06-30a40,40,0,0,1,56.57,56.56l-30.07,30.06a8,8,0,0,0,11.31,11.32L215.6,119.6a56,56,0,0,0,0-79.2ZM138.34,174.22l-30.06,30.06a40,40,0,1,1-56.56-56.57l30.05-30.05a8,8,0,0,0-11.32-11.32L40.4,136.4a56,56,0,0,0,79.2,79.2l30.06-30.07a8,8,0,0,0-11.32-11.31Z',
    sketch: 'M253.93,154.63c-1.32-1.46-24.09-26.22-61-40.56-1.72-18.42-8.46-35.17-19.41-47.92C158.87,49,137.58,40,112,40,60.48,40,26.89,86.18,25.49,88.15a8,8,0,0,0,13,9.31C38.8,97.05,68.81,56,112,56c20.77,0,37.86,7.11,49.41,20.57,7.42,8.64,12.44,19.69,14.67,32A140.87,140.87,0,0,0,140.6,104c-26.06,0-47.93,6.81-63.26,19.69C63.78,135.09,56,151,56,167.25A47.59,47.59,0,0,0,69.87,201.3c9.66,9.62,23.06,14.7,38.73,14.7,51.81,0,81.18-42.13,84.49-84.42a161.43,161.43,0,0,1,49,33.79,8,8,0,1,0,11.86-10.74Zm-94.46,21.64C150.64,187.09,134.66,200,108.6,200,83.32,200,72,183.55,72,167.25,72,144.49,93.47,120,140.6,120a124.34,124.34,0,0,1,36.78,5.68C176.93,144.44,170.46,162.78,159.47,176.27Z',
    trash: 'M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z',
    palette: 'M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Zm13,93.71A15.89,15.89,0,0,1,198.21,160H152a32,32,0,0,0-32,32,16,16,0,0,1-21.31,15.07C62.49,194.3,40,164,40,128a88,88,0,0,1,87.09-88h.9a88.35,88.35,0,0,1,88,87.25A88.86,88.86,0,0,1,213.81,147.6ZM140,76a12,12,0,1,1-12-12A12,12,0,0,1,140,76ZM96,100A12,12,0,1,1,84,88,12,12,0,0,1,96,100Zm0,56a12,12,0,1,1-12-12A12,12,0,0,1,96,156Zm88-56a12,12,0,1,1-12-12A12,12,0,0,1,184,100Z',
    gear: 'M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm109.94-52.79a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A112.1,112.1,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.62a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21Zm-15,34.91-28.57,16.25a8,8,0,0,0-3,3c-.58,1-1.19,2.06-1.81,3.06a7.94,7.94,0,0,0-1.22,4.21l-.15,32.25a95.89,95.89,0,0,1-25.37,14.3L134,199.13a8,8,0,0,0-3.91-1h-.19c-1.21,0-2.43,0-3.64,0a8.08,8.08,0,0,0-4.1,1l-28.84,16.1A96,96,0,0,1,67.88,201l-.11-32.2a8,8,0,0,0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.09,8.09,0,0,0-3-3.06l-28.6-16.29a90.49,90.49,0,0,1,0-28.26L61.67,97.63a8,8,0,0,0,3-3c.58-1,1.19-2.06,1.81-3.06a7.94,7.94,0,0,0,1.22-4.21l.15-32.25a95.89,95.89,0,0,1,25.37-14.3L122,56.87a8,8,0,0,0,4.1,1c1.21,0,2.43,0,3.64,0a8.08,8.08,0,0,0,4.1-1l28.84-16.1A96,96,0,0,1,188.12,55l.11,32.2a8,8,0,0,0,1.22,4.22c.62,1,1.23,2,1.8,3.06a8.09,8.09,0,0,0,3,3.06l28.6,16.29A90.49,90.49,0,0,1,222.9,142.12Z',
    back: 'M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z',
    edit: 'M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z',
    pin: 'M235.32,81.37,174.63,20.69a16,16,0,0,0-22.63,0L98.37,74.49c-10.66-3.34-35-7.37-60.4,13.14a16,16,0,0,0-1.29,23.78L85,159.71,42.34,202.34a8,8,0,0,0,11.32,11.32L96.29,171l48.29,48.29A16,16,0,0,0,155.9,224c.38,0,.75,0,1.13,0a15.93,15.93,0,0,0,11.64-6.33c19.64-26.1,17.75-47.32,13.19-60L235.33,104A16,16,0,0,0,235.32,81.37ZM224,92.69h0l-57.27,57.46a8,8,0,0,0-1.49,9.22c9.46,18.93-1.8,38.59-9.34,48.62L48,100.08c12.08-9.74,23.64-12.31,32.48-12.31A40.13,40.13,0,0,1,96.81,91a8,8,0,0,0,9.25-1.51L163.32,32,224,92.68Z',
    unpin: 'M53.92,34.62A8,8,0,1,0,42.08,45.38L67.37,73.2A69.82,69.82,0,0,0,38,87.63a16,16,0,0,0-1.29,23.78L85,159.71,42.34,202.34a8,8,0,0,0,11.32,11.32L96.29,171l48.29,48.29A16,16,0,0,0,155.9,224c.38,0,.75,0,1.13,0a15.93,15.93,0,0,0,11.64-6.33,89.75,89.75,0,0,0,11.58-20.27l21.84,24a8,8,0,1,0,11.84-10.76ZM155.9,208,48,100.08C58.23,91.83,69.2,87.72,80.66,87.81l87.16,95.88C165.59,193.56,160.24,202.23,155.9,208Zm79.42-104-44.64,44.79a8,8,0,1,1-11.33-11.3L224,92.7,163.32,32,122.1,73.35a8,8,0,0,1-11.33-11.29L152,20.7a16,16,0,0,1,22.63,0l60.69,60.68A16,16,0,0,1,235.32,104Z',
    thread: 'M232,64a32,32,0,1,0-40,31v17a8,8,0,0,1-8,8H96a23.84,23.84,0,0,0-8,1.38V95a32,32,0,1,0-16,0v66a32,32,0,1,0,16,0V144a8,8,0,0,1,8-8h88a24,24,0,0,0,24-24V95A32.06,32.06,0,0,0,232,64ZM64,64A16,16,0,1,1,80,80,16,16,0,0,1,64,64ZM96,192a16,16,0,1,1-16-16A16,16,0,0,1,96,192ZM200,80a16,16,0,1,1,16-16A16,16,0,0,1,200,80Z',
    out: 'M216,48V96a8,8,0,0,1-16,0V67.31l-50.34,50.35a8,8,0,0,1-11.32-11.32L188.69,56H160a8,8,0,0,1,0-16h48A8,8,0,0,1,216,48ZM106.34,138.34,56,188.69V160a8,8,0,0,0-16,0v48a8,8,0,0,0,8,8H96a8,8,0,0,0,0-16H67.31l50.35-50.34a8,8,0,0,0-11.32-11.32Z',
    in: 'M213.66,53.66,163.31,104H192a8,8,0,0,1,0,16H144a8,8,0,0,1-8-8V64a8,8,0,0,1,16,0V92.69l50.34-50.35a8,8,0,0,1,11.32,11.32ZM112,136H64a8,8,0,0,0,0,16H92.69L42.34,202.34a8,8,0,0,0,11.32,11.32L104,163.31V192a8,8,0,0,0,16,0V144A8,8,0,0,0,112,136Z',
    copy: 'M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z',
    folder: 'M245,110.64A16,16,0,0,0,232,104H216V88a16,16,0,0,0-16-16H130.67L102.94,51.2a16.14,16.14,0,0,0-9.6-3.2H40A16,16,0,0,0,24,64V208h0a8,8,0,0,0,8,8H211.1a8,8,0,0,0,7.59-5.47l28.49-85.47A16.05,16.05,0,0,0,245,110.64ZM93.34,64,123.2,86.4A8,8,0,0,0,128,88h72v16H69.77a16,16,0,0,0-15.18,10.94L40,158.7V64Zm112,136H43.1l26.67-80H232Z',
    eye: 'M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z',
    split: 'M104,32H64A16,16,0,0,0,48,48V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,104,32Zm0,176H64V48h40ZM192,32H152a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,192,32Zm0,176H152V48h40Z',
    check: 'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z',
    tag: 'M243.31,136,144,36.69A15.86,15.86,0,0,0,132.69,32H40a8,8,0,0,0-8,8v92.69A15.86,15.86,0,0,0,36.69,144L136,243.31a16,16,0,0,0,22.63,0l84.68-84.68a16,16,0,0,0,0-22.63Zm-96,96L48,132.69V48h84.69L232,147.31ZM96,84A12,12,0,1,1,84,72,12,12,0,0,1,96,84Z',
    h: 'M208,56V200a8,8,0,0,1-16,0V136H64v64a8,8,0,0,1-16,0V56a8,8,0,0,1,16,0v64H192V56a8,8,0,0,1,16,0Z',
    b: 'M178.48,115.7A44,44,0,0,0,148,40H80a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8h80a48,48,0,0,0,18.48-92.3ZM88,56h60a28,28,0,0,1,0,56H88Zm72,136H88V128h72a32,32,0,0,1,0,64Z',
    i: 'M200,56a8,8,0,0,1-8,8H157.77L115.1,192H144a8,8,0,0,1,0,16H64a8,8,0,0,1,0-16H98.23L140.9,64H112a8,8,0,0,1,0-16h80A8,8,0,0,1,200,56Z',
    code: 'M69.12,94.15,28.5,128l40.62,33.85a8,8,0,1,1-10.24,12.29l-48-40a8,8,0,0,1,0-12.29l48-40a8,8,0,0,1,10.24,12.3Zm176,27.7-48-40a8,8,0,1,0-10.24,12.3L227.5,128l-40.62,33.85a8,8,0,1,0,10.24,12.29l48-40a8,8,0,0,0,0-12.29ZM162.73,32.48a8,8,0,0,0-10.25,4.79l-64,176a8,8,0,0,0,4.79,10.26A8.14,8.14,0,0,0,96,224a8,8,0,0,0,7.52-5.27l64-176A8,8,0,0,0,162.73,32.48Z',
    bullets: 'M80,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H88A8,8,0,0,1,80,64Zm136,56H88a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Zm0,64H88a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16ZM44,52A12,12,0,1,0,56,64,12,12,0,0,0,44,52Zm0,64a12,12,0,1,0,12,12A12,12,0,0,0,44,116Zm0,64a12,12,0,1,0,12,12A12,12,0,0,0,44,180Z',
    numbers: 'M224,128a8,8,0,0,1-8,8H104a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM104,72H216a8,8,0,0,0,0-16H104a8,8,0,0,0,0,16ZM216,184H104a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16ZM43.58,55.16,48,52.94V104a8,8,0,0,0,16,0V40a8,8,0,0,0-11.58-7.16l-16,8a8,8,0,0,0,7.16,14.32ZM79.77,156.72a23.73,23.73,0,0,0-9.6-15.95,24.86,24.86,0,0,0-34.11,4.7,23.63,23.63,0,0,0-3.57,6.46,8,8,0,1,0,15,5.47,7.84,7.84,0,0,1,1.18-2.13,8.76,8.76,0,0,1,12-1.59A7.91,7.91,0,0,1,63.93,159a7.64,7.64,0,0,1-1.57,5.78,1,1,0,0,0-.08.11L33.59,203.21A8,8,0,0,0,40,216H72a8,8,0,0,0,0-16H56l19.08-25.53A23.47,23.47,0,0,0,79.77,156.72Z',
    tasks: 'M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM224,48V208a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H208A16,16,0,0,1,224,48ZM208,208V48H48V208H208Z',
    quote: 'M100,56H40A16,16,0,0,0,24,72v64a16,16,0,0,0,16,16h60v8a32,32,0,0,1-32,32,8,8,0,0,0,0,16,48.05,48.05,0,0,0,48-48V72A16,16,0,0,0,100,56Zm0,80H40V72h60ZM216,56H156a16,16,0,0,0-16,16v64a16,16,0,0,0,16,16h60v8a32,32,0,0,1-32,32,8,8,0,0,0,0,16,48.05,48.05,0,0,0,48-48V72A16,16,0,0,0,216,56Zm0,80H156V72h60Z',
    block: 'M58.34,101.66l-32-32a8,8,0,0,1,0-11.32l32-32A8,8,0,0,1,69.66,37.66L43.31,64,69.66,90.34a8,8,0,0,1-11.32,11.32Zm40,0a8,8,0,0,0,11.32,0l32-32a8,8,0,0,0,0-11.32l-32-32A8,8,0,0,0,98.34,37.66L124.69,64,98.34,90.34A8,8,0,0,0,98.34,101.66ZM200,40H176a8,8,0,0,0,0,16h24V200H56V136a8,8,0,0,0-16,0v64a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Z',
    play: 'M232.4,114.49,88.32,26.35a16,16,0,0,0-16.2-.3A15.86,15.86,0,0,0,64,39.87V216.13A15.94,15.94,0,0,0,80,232a16.07,16.07,0,0,0,8.36-2.35L232.4,141.51a15.81,15.81,0,0,0,0-27ZM80,215.94V40l143.83,88Z',
    pause: 'M200,32H160a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm0,176H160V48h40ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Zm0,176H56V48H96Z',
    external: 'M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z',
    select: 'M168,132.69,214.08,115l.33-.13A16,16,0,0,0,213,85.07L52.92,32.8A15.95,15.95,0,0,0,32.8,52.92L85.07,213a15.82,15.82,0,0,0,14.41,11l.78,0a15.84,15.84,0,0,0,14.61-9.59l.13-.33L132.69,168,184,219.31a16,16,0,0,0,22.63,0l12.68-12.68a16,16,0,0,0,0-22.63ZM195.31,208,144,156.69a16,16,0,0,0-26,4.93c0,.11-.09.22-.13.32l-17.65,46L48,48l159.85,52.2-45.95,17.64-.32.13a16,16,0,0,0-4.93,26h0L208,195.31Z',
    line: 'M214.64,41.36a32,32,0,0,0-50.2,38.89L80.25,164.44a32.06,32.06,0,0,0-38.89,4.94h0a32,32,0,1,0,50.2,6.37l84.19-84.19a32,32,0,0,0,38.89-50.2Zm-139.33,162a16,16,0,0,1-22.64-22.64h0a16,16,0,0,1,22.63,0h0A16,16,0,0,1,75.31,203.33Zm128-128a16,16,0,1,1,0-22.63A16,16,0,0,1,203.33,75.3Z',
    rect: 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,160H40V56H216V200Z',
    ellipse: 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Z',
    arrow: 'M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z',
    text: 'M208,56V88a8,8,0,0,1-16,0V64H136V192h24a8,8,0,0,1,0,16H96a8,8,0,0,1,0-16h24V64H64V88a8,8,0,0,1-16,0V56a8,8,0,0,1,8-8H200A8,8,0,0,1,208,56Z',
    eraser: 'M225,80.4,183.6,39a24,24,0,0,0-33.94,0L31,157.66a24,24,0,0,0,0,33.94l30.06,30.06A8,8,0,0,0,66.74,224H216a8,8,0,0,0,0-16h-84.7L225,114.34A24,24,0,0,0,225,80.4ZM108.68,208H70.05L42.33,180.28a8,8,0,0,1,0-11.31L96,115.31,148.69,168Zm105-105L160,156.69,107.31,104,161,50.34a8,8,0,0,1,11.32,0l41.38,41.38a8,8,0,0,1,0,11.31Z',
    undo: 'M224,128a96,96,0,0,1-94.71,96H128A95.38,95.38,0,0,1,62.1,197.8a8,8,0,0,1,11-11.63A80,80,0,1,0,71.43,71.39a3.07,3.07,0,0,1-.26.25L44.59,96H72a8,8,0,0,1,0,16H24a8,8,0,0,1-8-8V56a8,8,0,0,1,16,0V85.8L60.25,60A96,96,0,0,1,224,128Z',
    redo: 'M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1,0-16H211.4L184.81,71.64l-.25-.24a80,80,0,1,0-1.67,114.78,8,8,0,0,1,11,11.63A95.44,95.44,0,0,1,128,224h-1.32A96,96,0,1,1,195.75,60L224,85.8V56a8,8,0,1,1,16,0Z',
    image: 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,16V158.75l-26.07-26.06a16,16,0,0,0-22.63,0l-20,20-44-44a16,16,0,0,0-22.62,0L40,149.37V56ZM40,172l52-52,80,80H40Zm176,28H194.63l-36-36,20-20L216,181.38V200ZM144,100a12,12,0,1,1,12,12A12,12,0,0,1,144,100Z',
    save: 'M219.31,72,184,36.69A15.86,15.86,0,0,0,172.69,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V83.31A15.86,15.86,0,0,0,219.31,72ZM168,208H88V152h80Zm40,0H184V152a16,16,0,0,0-16-16H88a16,16,0,0,0-16,16v56H48V48H172.69L208,83.31ZM160,72a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h56A8,8,0,0,1,160,72Z',
    x: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
    rows: 'M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM40,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16ZM216,184H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z',
    sort: 'M40,128a8,8,0,0,1,8-8h72a8,8,0,0,1,0,16H48A8,8,0,0,1,40,128Zm8-56h56a8,8,0,0,0,0-16H48a8,8,0,0,0,0,16ZM184,184H48a8,8,0,0,0,0,16H184a8,8,0,0,0,0-16ZM229.66,82.34l-40-40a8,8,0,0,0-11.32,0l-40,40a8,8,0,0,0,11.32,11.32L176,67.31V144a8,8,0,0,0,16,0V67.31l26.34,26.35a8,8,0,0,0,11.32-11.32Z',
    keyboard: 'M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,144H32V64H224V192Zm-16-64a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,128Zm0-32a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16H200A8,8,0,0,1,208,96ZM72,160a8,8,0,0,1-8,8H56a8,8,0,0,1,0-16h8A8,8,0,0,1,72,160Zm96,0a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,160Zm40,0a8,8,0,0,1-8,8h-8a8,8,0,0,1,0-16h8A8,8,0,0,1,208,160Z',
    download: 'M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z',
    fit: 'M216,48V88a8,8,0,0,1-16,0V56H168a8,8,0,0,1,0-16h40A8,8,0,0,1,216,48ZM88,200H56V168a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H88a8,8,0,0,0,0-16Zm120-40a8,8,0,0,0-8,8v32H168a8,8,0,0,0,0,16h40a8,8,0,0,0,8-8V168A8,8,0,0,0,208,160ZM88,40H48a8,8,0,0,0-8,8V88a8,8,0,0,0,16,0V56H88a8,8,0,0,0,0-16Z',
    compose: 'M229.66,58.34l-32-32a8,8,0,0,0-11.32,0l-96,96A8,8,0,0,0,88,128v32a8,8,0,0,0,8,8h32a8,8,0,0,0,5.66-2.34l96-96A8,8,0,0,0,229.66,58.34ZM124.69,152H104V131.31l64-64L188.69,88ZM200,76.69,179.31,56,192,43.31,212.69,64ZM224,128v80a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32h80a8,8,0,0,1,0,16H48V208H208V128a8,8,0,0,1,16,0Z',
    squiggle: 'M205.67,189.66a14.61,14.61,0,0,0,0,20.68,8,8,0,0,1-11.32,11.32,30.64,30.64,0,0,1,0-43.32l9.38-9.37A14.63,14.63,0,0,0,183,148.28L116.28,215A30.63,30.63,0,0,1,73,171.72L171.72,73A14.63,14.63,0,0,0,151,52.28L84.28,119A30.63,30.63,0,0,1,41,75.72L82.34,34.34A8,8,0,0,1,93.65,45.66L52.27,87A14.63,14.63,0,0,0,73,107.72L139.72,41A30.63,30.63,0,0,1,183,84.28L84.28,183A14.63,14.63,0,0,0,105,203.72L171.72,137A30.63,30.63,0,0,1,215,180.28Z',
    terminal: 'M128,128a8,8,0,0,1-3,6.25l-40,32a8,8,0,1,1-10-12.5L107.19,128,75,102.25a8,8,0,1,1,10-12.5l40,32A8,8,0,0,1,128,128Zm48,24H136a8,8,0,0,0,0,16h40a8,8,0,0,0,0-16Zm56-96V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM216,200V56H40V200H216Z'
  };

  // ---- Small helpers ---------------------------------------------------------

  function h(tag, props, ...kids) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === false) return;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'text') node.textContent = value;
      else if (key === 'value') node.value = value;
      else node.setAttribute(key, value === true ? '' : value);
    });
    node.append(...kids.flat(9).filter(kid => kid || kid === 0));
    return node;
  }
  function ic(name, className) {
    const svg = document.createElementNS(SVG, 'svg'), path = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', '0 0 256 256');
    svg.setAttribute('class', 'ic' + (className ? ' ' + className : ''));
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', ICONS[name] || '');
    svg.append(path);
    return svg;
  }
  const iconButton = (name, label, run, more) => h('button', Object.assign({ type: 'button', class: 'ib', 'aria-label': label, title: label, onclick: run, 'data-key': 'b:' + label }, more), ic(name));
  const button = (label, run, className, icon) => h('button', { type: 'button', class: 'bt ' + (className || ''), onclick: run, 'data-key': 'b:' + label }, icon && ic(icon), label);
  const kbd = text => h('kbd', { text });
  const calm = () => root.classList.contains('motion-off') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const some = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const dayOf = date => Math.round(Date.parse(date + 'T00:00:00Z') / 864e5);
  const shortDate = date => { const p = date.split('-'); return `${+p[2]} ${MONTHS[p[1] - 1].slice(0, 3)}${p[0] === lib.TODAY.slice(0, 4) ? '' : ' ' + p[0]}`; };
  const longDate = date => { const p = date.split('-'); return `${MONTHS[p[1] - 1].slice(0, 3)} ${+p[2]}, ${p[0]}`; };
  function bucket(date) {
    const gap = dayOf(lib.TODAY) - dayOf(date), p = date.split('-');
    return gap < 0 ? 'Upcoming' : gap === 0 ? 'Today' : gap === 1 ? 'Yesterday' : gap < 7 ? 'Past 7 days'
      : date.slice(0, 7) === lib.TODAY.slice(0, 7) ? 'Earlier this month' : `${MONTHS[p[1] - 1]} ${p[0]}`;
  }
  const meta = item => item.kind === 'sketch' ? 'Sketch' : `${NAMES[item.kind]} · ${item.read} read`;
  const dataUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  // Tells the page what a visitor just did, for the list of things to try.
  const did = (what, app) => document.dispatchEvent(new CustomEvent('rehub:did', { detail: { what, app } }));

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (error) { /* older browsers and plain files */ }
    const box = h('textarea', { style: 'position:fixed;opacity:0' }), back = document.activeElement;
    box.value = text;
    document.body.append(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { /* told below */ }
    box.remove();
    if (back && back.focus) back.focus({ preventScroll: true });
    return ok;
  }
  function download(name, content, type) {
    const link = h('a', { href: URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain' })), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }

  // A drawing in the colours of the theme. One brought in from outside is only
  // ever shown as an image, where nothing inside it can run.
  function drawing(item) {
    if (!item.doc) return h('img', { class: 'art', src: dataUrl(item.svg || item.text), alt: item.title });
    const box = h('div', { class: 'art' });
    box.innerHTML = sketch.file(item.title, item.doc, true).replace(/<title>.*<\/title>\n/, '');
    return box;
  }

  // ---- Settings shared by every window on the page ------------------------------

  const prefs = { theme: root.dataset.theme || 'light', font: 'sans', size: 17 };
  function setTheme(name, system = false) {
    if (!THEMES.some(theme => theme[0] === name)) return;
    prefs.theme = name;
    root.dataset.theme = name;
    root.dataset.appearance = system ? 'system' : name;
    document.dispatchEvent(new CustomEvent('rehub:theme', { detail: name }));
    apps.forEach(app => app.refresh());
    if (!system) did('look');
  }
  function setReading(change) {
    Object.assign(prefs, change);
    root.dataset.reading = prefs.font;
    root.style.setProperty('--read-size', prefs.size + 'px');
    apps.forEach(app => app.refresh());
  }

  // ---- Markdown to page elements ---------------------------------------------------

  const INLINE = /(`+)(.+?)\1|\[\[([^\]|]+)(?:\|([^\]]*))?\]\]|!?\[([^\]]*)\]\(([^)\s]*)\)|\*\*(.+?)\*\*|\*([^\s*](?:.*?[^\s*])?)\*|(?<![\p{L}\p{N}])_([^\s_](?:.*?[^\s_])?)_(?![\p{L}\p{N}])|~~(.+?)~~|(https?:\/\/[^\s<>)]+)/u;

  // The two views of NEOWISE from the film are bundled with the sample.
  function comet(alt) {
    const label = h('span', { class: 'comet__label' }, ic('pencilLine'), 'View sketch');
    return h('button', { type: 'button', class: 'comet', 'data-key': 'comet', onclick(event) {
      const showSketch = event.currentTarget.classList.toggle('is-sketch');
      label.replaceChildren(ic(showSketch ? 'image' : 'pencilLine'), showSketch ? 'View sky' : 'View sketch');
    } }, h('img', { src: 'media/comet.webp', alt, width: 1920, height: 1080 }),
    h('img', { class: 'comet__sketch', src: 'media/two-tails.svg', alt: '', loading: 'lazy' }), label);
  }

  // `on.open(item)`, `on.lost(title)`, `on.away(url)` and `on.task(nth, done)`.
  function inline(text, on) {
    const out = [];
    for (let m; text && (m = text.match(INLINE)); text = text.slice(m.index + m[0].length)) {
      if (m.index) out.push(text.slice(0, m.index));
      if (m[2] !== undefined) out.push(h('code', { text: m[2] }));
      else if (m[3] !== undefined) {
        const title = m[3].trim(), item = lib.resolve(title);
        out.push(h('a', { href: '#demo', class: item ? '' : 'is-lost', title: item ? '' : `No item titled “${title}” yet`, onclick: event => { event.preventDefault(); if (item) on.open(item); else on.lost(title); } }, (m[4] || title).trim()));
      } else if (m[6] !== undefined || m[11] !== undefined) {
        const url = m[6] !== undefined ? m[6] : m[11];
        // Only the bundled illustration can load inline. Imported Markdown
        // cannot trigger a remote image request or read a local file.
        if (url === 'media/comet.webp' && m[0].startsWith('![')) out.push(comet(m[5]));
        else if (/^https?:\/\//i.test(url)) out.push(h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', onclick: event => on.away && on.away(url, event) }, m[6] !== undefined ? inline(m[5], on) : url));
        else out.push(m[5] || url);
      } else if (m[7] !== undefined) out.push(h('strong', null, inline(m[7], on)));
      else if (m[10] !== undefined) out.push(h('s', null, inline(m[10], on)));
      else out.push(h('em', null, inline(m[8] !== undefined ? m[8] : m[9], on)));
    }
    if (text) out.push(text);
    return out;
  }

  const ITEM = /^(\s*)([-*+]|(\d{1,3})[.)])\s+(.*)$/;
  function markdown(body, on, level) {
    const lines = body.replace(/\r\n/g, '\n').split('\n'), out = [], ticks = {};
    lib.tasks(body).forEach(task => { ticks[task.row] = task; });
    const line = (tag, text, row, more) => h(tag, Object.assign({ 'data-line': row }, more), inline(text, on));
    const entry = item => {
      const task = ticks[item.row];
      if (!task) return line('li', item.text, item.row);
      const label = lib.strip(task.text);
      const box = h('button', { type: 'button', class: 'tick', role: 'checkbox', 'aria-checked': String(task.done), 'aria-label': label, disabled: !on.task, 'data-key': `task:${task.nth}`, onclick: () => on.task(task.nth, !task.done) }, ic('check'));
      return h('li', { class: 'task' + (task.done ? ' is-done' : ''), 'data-line': item.row }, box, h('span', null, inline(task.text, on), task.answer && [' — ', inline(task.answer, on)]));
    };
    const nest = (items, from) => {
      const first = items[from], node = h(first.start ? 'ol' : 'ul', { start: first.start && first.start !== '1' ? first.start : null });
      let i = from;
      while (i < items.length && items[i].indent >= first.indent) {
        if (items[i].indent > first.indent + 1 && node.lastChild) {
          const sub = nest(items, i);
          node.lastChild.append(sub[0]);
          i = sub[1];
        } else node.append(entry(items[i++]));
      }
      return [node, i];
    };
    for (let i = 0; i < lines.length;) {
      const text = lines[i], row = i, t = text.trim();
      const head = text.match(/^ {0,3}(#{1,6}) (.*?)\s*#*$/), fence = t.match(/^(```|~~~)/);
      if (!t) i++;
      else if (fence) {
        const code = [];
        for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) code.push(lines[i]);
        i++;
        const chart = /^\s*(flowchart|graph)\s/.test(code[0] || '') && sketch.flow(code.join('\n'), sketch.SCREEN);
        if (chart && chart.nodes) {
          const box = h('div', { class: 'art art--in', 'data-line': row });
          box.innerHTML = `<svg xmlns="${SVG}" viewBox="0 0 ${chart.w} ${chart.h}" width="${chart.w}" height="${chart.h}" role="img" aria-label="Flowchart">${chart.svg}</svg>`;
          out.push(box);
        } else out.push(h('pre', { 'data-line': row, tabindex: '0' }, h('code', { text: code.join('\n') })));
      } else if (head) { out.push(line('h' + Math.min(6, head[1].length + (level || 2)), head[2], row, { class: 'h' + Math.min(4, head[1].length) })); i++; }
      else if (/^([-*_] ?){3,}$/.test(t)) { out.push(h('hr')); i++; }
      else if (t[0] === '>') {
        const said = [];
        for (; i < lines.length && lines[i].trim()[0] === '>'; i++) said.push(lines[i].trim().replace(/^> ?/, ''));
        out.push(line('blockquote', said.join(' '), row));
      } else if (t[0] === '|' && /^\|?[\s:|-]+$/.test((lines[i + 1] || '').trim()) && /-/.test(lines[i + 1])) {
        const cells = value => value.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()), rows = [];
        const top = cells(t);
        for (i += 2; i < lines.length && lines[i].trim()[0] === '|'; i++) rows.push(cells(lines[i]));
        out.push(h('div', { class: 'table', 'data-line': row }, h('table', null, h('tr', null, top.map(cell => h('th', null, inline(cell, on)))), rows.map(cs => h('tr', null, cs.map(cell => h('td', null, inline(cell, on))))))));
      } else if (ITEM.test(text)) {
        const items = [];
        for (; i < lines.length; i++) {
          const m = lines[i].match(ITEM);
          if (m) items.push({ indent: m[1].length, start: m[3], text: m[4], row: i });
          else if (/^\s+\S/.test(lines[i]) && items.length) items[items.length - 1].text += ' ' + lines[i].trim();
          else break;
        }
        for (let at = 0; at < items.length;) { const part = nest(items, at); out.push(part[0]); at = part[1]; }
      } else {
        const said = [];
        for (; i < lines.length && lines[i].trim() && (i === row || !/^( {0,3}#{1,6} |\s*(```|~~~|>|\|))/.test(lines[i]) && !ITEM.test(lines[i])); i++) said.push(lines[i].trim());
        out.push(line('p', said.join(' '), row));
      }
    }
    return out;
  }

  // Lights up the words of a search in a finished text.
  function light(box, query) {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), texts = [];
    while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(node => {
      const parts = lib.pieces(node.data, query);
      if (parts.some(part => part[1])) node.replaceWith(...parts.map(part => part[1] ? h('mark', { text: part[0] }) : part[0]));
    });
    return box.querySelector('mark');
  }
  const marked = (tag, className, text, query) => h(tag, { class: className }, query ? lib.pieces(text, query).map(part => part[1] ? h('mark', { text: part[0] }) : part[0]) : text);

  // ---- One window ----------------------------------------------------------------------

  const views = {};

  function mount(host, options) {
    const app = { host, narrow: false, dirty: null };
    let at = Object.assign({ view: 'home' }, options && options.start), trail = [], recent = [], sideOpen = true, drawer = false;
    let closeOver = null, toastTimer = 0, folds = {};

    const side = h('div', { class: 'app__side' }), top = h('div', { class: 'app__top' }), bar = h('div', { class: 'app__bar' });
    const view = h('div', { class: 'app__view', tabindex: '-1' }), over = h('div', { class: 'app__over', hidden: true });
    const toastBox = h('div', { class: 'app__toast', role: 'status' }), hint = h('div', { class: 'app__hint', role: 'status', hidden: true });
    const scrim = h('div', { class: 'app__scrim', onclick: () => { drawer = false; layout(); } });
    const drop = h('div', { class: 'app__drop', hidden: true }, h('p', null, ic('in'), 'Drop files to add them to this library'), h('p', { class: 'sm', text: 'Markdown, text and SVG. They stay in this page.' }));
    const main = h('div', { class: 'app__main' }, top, bar, view);
    const frame = h('div', { class: 'app', role: 'group', 'aria-label': (options && options.label) || 'Re-Hub, working demo window' }, side, scrim, main, hint, toastBox, drop, over);

    // ---- Layout

    function layout() {
      const v = views[at.view], bare = !!(v.bare && v.bare(at));
      frame.classList.toggle('is-narrow', app.narrow);
      frame.classList.toggle('is-closed', bare || app.narrow || !sideOpen);
      frame.classList.toggle('is-drawer', app.narrow && drawer && !bare);
      side.inert = (bare || app.narrow || !sideOpen) && !(app.narrow && drawer && !bare);
      frame.dataset.view = at.view;
    }
    function toggleSide() {
      if (app.narrow) drawer = !drawer; else sideOpen = !sideOpen;
      drawTop();
      layout();
      if (app.narrow && drawer) { const first = side.querySelector('[data-key="side"]'); if (first) first.focus({ preventScroll: true }); }
    }

    // ---- Moving about

    function leave(run) {
      const v = views[at.view];
      if (v.guard) v.guard(app, at, run); else run();
    }
    function go(name, more, quiet) {
      closeAny();
      leave(() => {
        if (views[at.view].close) views[at.view].close(app, at);
        if (!(quiet && quiet.replace)) trail.push(Object.assign({}, at, { scroll: view.scrollTop }));
        if (trail.length > 40) trail.shift();
        at = Object.assign({ view: name }, more);
        drawer = false;
        render(true, quiet);
      });
    }
    function back() {
      closeAny();
      leave(() => {
        if (views[at.view].close) views[at.view].close(app, at);
        do at = trail.pop() || { view: 'home' }; while (at.path && !lib.get(at.path));
        if (at.live) at.live = null;
        render(true);
      });
    }
    function open(item, more) {
      recent = [item.path].concat(recent.filter(path => path !== item.path)).slice(0, 12);
      go('reader', Object.assign({ path: item.path }, more));
    }

    // ---- Drawing. What is typed, focused and scrolled survives a redraw.

    function remember() {
      const active = document.activeElement, holder = active && frame.contains(active) && active.closest('[data-key]');
      return { inside: !!active && frame.contains(active), key: holder && holder.dataset.key, from: holder && holder.selectionStart, to: holder && holder.selectionEnd, scroll: view.scrollTop };
    }
    function recall(kept, moved) {
      if (!moved) view.scrollTop = kept.scroll;
      if (!kept.inside || closeOver || frame.contains(document.activeElement) && document.activeElement !== document.body) return;
      const again = !moved && kept.key && frame.querySelector(`[data-key="${CSS.escape(kept.key)}"]`);
      (again || view).focus({ preventScroll: true });
      if (again && kept.from !== undefined && kept.from !== null && again.setSelectionRange) again.setSelectionRange(kept.from, kept.to);
    }
    function render(moved, quiet) {
      const v = views[at.view], kept = remember();
      if (at.path && !lib.get(at.path) && !v.holds) { at = { view: 'library' }; return render(true, quiet); }
      drawSide();
      drawTop();
      if (moved || !v.holds) {
        view.className = 'app__view v-' + at.view;
        view.replaceChildren(...[v.draw(app, at)].flat());
        if (moved) view.scrollTop = at.scroll || 0;
      }
      layout();
      recall(kept, moved);
      if (moved && v.shown) v.shown(app, at, quiet);
      if (!moved && v.redrawn) v.redrawn(app, at);
      if (moved) document.dispatchEvent(new CustomEvent('rehub:view', { detail: { app, view: at.view } }));
      if (moved && !quiet) app.hint('');
    }
    app.refresh = () => render(false);

    function drawTop() {
      const v = views[at.view], hidden = app.narrow || !sideOpen;
      const crumbs = v.crumbs(app, at).slice(app.narrow ? -2 : 0), tools = v.tools ? v.tools(app, at).filter(Boolean) : [], bare = v.bare && v.bare(at);
      const split = app.narrow && tools.length > 1;
      top.replaceChildren(...[
        h('span', { class: 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        (hidden && !bare) && iconButton(app.narrow ? 'rows' : 'sidebar', app.narrow ? 'Open the sidebar' : 'Show the sidebar', toggleSide, { 'data-key': 'side' }),
        v.root ? null : iconButton('back', 'Back', back),
        h('nav', { class: 'crumbs', 'aria-label': 'You are here' }, crumbs.map((crumb, i) => [i > 0 && ic('right', 'ic--s'), crumb[1]
          ? h('button', { type: 'button', onclick: crumb[1], 'data-key': 'crumb' + i, text: crumb[0] }) : h('span', { 'aria-current': 'page', text: crumb[0] })])),
        !split && h('div', { class: 'tools' }, tools)
      ].filter(Boolean));
      bar.replaceChildren(...(split ? [h('div', { class: 'tools' }, tools)] : []));
      bar.hidden = !split;
    }

    function drawSide() {
      const items = lib.all(), asked = lib.questions().reduce((sum, group) => sum + group.list.filter(q => !q.done).length, 0);
      const pinned = items.filter(item => item.pinned), latest = recent.map(lib.get).filter(item => item && !item.pinned).slice(0, 5);
      const row = (icon, label, run, on, count, key) => h('button', { type: 'button', class: 'row' + (on ? ' is-on' : ''), 'aria-current': on ? 'page' : null, onclick: run, 'data-key': 'row:' + (key || label) }, ic(icon), h('span', { text: label }), count ? h('small', { text: count }) : null);
      const group = (name, list) => list.length > 0 && [
        h('button', { type: 'button', class: 'fold', 'aria-expanded': String(!folds[name]), 'data-key': 'fold:' + name, onclick: () => { folds[name] = !folds[name]; app.refresh(); } }, name, ic(folds[name] ? 'right' : 'down', 'ic--s')),
        !folds[name] && list.map(item => row(item.kind, item.title, () => open(item), at.path === item.path, 0, name + item.path))
      ];
      side.replaceChildren(
        h('div', { class: 'side__top' }, h('span', { class: 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), iconButton('sidebar', app.narrow ? 'Close the sidebar' : 'Hide the sidebar', toggleSide, { 'data-key': 'side' })),
        h('button', { type: 'button', class: 'folderb', 'aria-haspopup': 'menu', 'data-key': 'folder', onclick: event => menu(event.currentTarget, [
          ['check', 'ResearchHub', () => {}], ['folder', 'Look at the files', () => app.disk()], ['undo', 'Reset the sample library', resetSample]
        ]) }, h('span', { class: 'mark' }, ic('asterisk')), h('span', null, h('b', { text: 'Re-Hub' }), h('small', { text: 'Documents/ResearchHub' })), ic('updown')),
        h('div', { class: 'side__go' },
          h('button', { type: 'button', class: 'find-b', onclick: () => app.palette(), 'data-key': 'search' }, ic('search'), h('span', { text: 'Search' }), kbd(MOD + 'K')),
          h('span', { class: 'new' }, h('button', { type: 'button', 'aria-label': 'New note', title: 'New note', 'data-key': 'new', onclick: () => app.write('note') }, ic('plus')),
            h('button', { type: 'button', 'aria-label': 'New chat, source or sketch', title: 'More to create', 'aria-haspopup': 'menu', 'data-key': 'newmore', onclick: event => menu(event.currentTarget, [
              ['note', 'New note', () => app.write('note')], ['chat', 'New chat', () => app.write('chat')], ['source', 'New source', () => app.write('source')], ['sketch', 'New sketch', () => go('studio')]
            ]) }, ic('down', 'ic--s')))),
        h('nav', { class: 'side__nav', 'aria-label': 'Demo window' },
          row('home', 'Home', () => go('home'), at.view === 'home'),
          row('books', 'Library', () => go('library'), at.view === 'library', items.length),
          row('hash', 'Topics', () => go('topics'), at.view === 'topics'),
          row('pencilLine', 'Sketchbook', () => go('sketchbook'), at.view === 'sketchbook'),
          row('question', 'Open questions', () => go('questions'), at.view === 'questions', asked),
          group('Pinned', pinned), group('Recent', latest)),
        h('div', { class: 'side__foot' }, h('span', { class: 'ok', text: 'Local files' }),
          iconButton('trash', 'Trash', () => go('trash')),
          iconButton('palette', 'Next theme', () => { const i = THEMES.findIndex(theme => theme[0] === prefs.theme); setTheme(THEMES[(i + 1) % THEMES.length][0]); }),
          iconButton('gear', 'Settings', () => go('settings')))
      );
    }

    // ---- What lies over the window: menus, dialogs, panels

    function closeAny() { if (closeOver) closeOver(); }
    function show(node, set) {
      closeAny();
      set = set || {};
      const kept = remember(), from = document.activeElement;
      const close = () => {
        if (closeOver !== close) return;
        closeOver = null;
        over.hidden = true;
        over.replaceChildren();
        main.inert = false;
        layout();
        if (set.closed) set.closed();
        if (from && from !== document.body && from.isConnected) from.focus({ preventScroll: true });
        else if (kept.inside) recall(kept, true);
      };
      over.className = 'app__over ' + (set.className || '');
      over.replaceChildren(h('div', { class: 'app__veil', onclick: () => { if (!set.firm) close(); } }), node);
      over.hidden = false;
      main.inert = side.inert = true;
      closeOver = close;
      const first = node.querySelector('[autofocus], input, textarea') || node.querySelector('button, a, [tabindex]') || node;
      first.focus({ preventScroll: true });
      return close;
    }
    // Tab stays inside a panel that is open.
    over.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const stops = [...over.querySelectorAll('button, a[href], input, textarea, select, [tabindex="0"]')].filter(node => !node.disabled && node.offsetParent !== null);
      const last = stops[stops.length - 1];
      if (!stops.length) return;
      if (event.shiftKey && document.activeElement === stops[0]) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); stops[0].focus(); }
    });
    // Rows are [icon, label, run, is current].
    function menu(anchor, rows) {
      const box = h('div', { class: 'menu-p', role: 'menu', onkeydown: event => {
        const list = [...box.children], i = list.indexOf(document.activeElement);
        const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[event.key];
        if (n === undefined) return;
        event.preventDefault();
        list[(n + list.length) % list.length].focus();
      } }, rows.map(row => h('button', { type: 'button', role: 'menuitem', onclick: () => { closeAny(); row[2](); } }, ic(row[0]), row[1], row[3] && ic('check', 'ic--end'))));
      show(box, { className: 'is-menu' });
      const a = anchor.getBoundingClientRect(), f = frame.getBoundingClientRect(), wide = box.offsetWidth, high = box.offsetHeight;
      const left = Math.min(a.left - f.left, f.width - wide - 8), below = a.bottom - f.top + 4;
      box.style.left = Math.max(8, a.right - f.left > f.width - 40 ? a.right - f.left - wide : left) + 'px';
      box.style.top = Math.max(8, below + high > f.height - 8 ? a.top - f.top - high - 4 : below) + 'px';
    }
    // Buttons are [label, run, class]. Never focus a destructive default.
    function ask(title, words, buttons, note) {
      const id = 'd' + Math.random().toString(36).slice(2, 8);
      const art = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
      const danger = buttons[0][2] === 'bt--bad';
      art.setAttribute('aria-hidden', 'true');
      use.setAttribute('href', danger ? '#rh-art-folder' : '#rh-art-draft');
      art.append(use);
      show(h('div', { class: 'card ask', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': id, 'aria-describedby': id + 'w' },
        iconButton('x', 'Close', closeAny), art, h('h3', { id, text: title }), h('p', { id: id + 'w', text: words }),
        h('div', { class: 'ask__go' }, buttons.map((b, i) => h('button', { type: 'button', class: 'bt ' + (b[2] || (i ? '' : 'bt--do')), autofocus: i === (danger ? 1 : 0), onclick: () => { closeAny(); b[1](); } }, b[0]))), note && h('p', { class: 'sm', text: note })));
    }
    function panel(title, body, className) {
      const id = 'p' + Math.random().toString(36).slice(2, 8);
      return show(h('div', { class: 'card panel ' + (className || ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id }, h('div', { class: 'panel__top' }, h('h3', { id, text: title }), iconButton('x', 'Close', closeAny)), body));
    }
    function toast(text, label, run) {
      clearTimeout(toastTimer);
      const end = () => toastBox.replaceChildren();
      toastBox.replaceChildren(h('p', { class: 'toast' }, h('span', { text }), label && h('button', { type: 'button', onclick: () => { end(); run(); }, text: label })));
      toastTimer = setTimeout(end, label ? 8000 : 4000);
    }
    app.hint = text => { if (text) toastBox.replaceChildren(); hint.hidden = !text; hint.replaceChildren(...(text ? [h('span', { text }), iconButton('x', 'Hide this hint', () => app.hint(''))] : [])); };

    // ---- Things every view can ask for

    function resetSample() {
      const run = () => { lib.reset(); apps.forEach(other => other.clear()); toast('The sample library has been restored.'); };
      ask('Reset the sample library?', 'This removes your edits and imported files from both demo windows. Your original files stay on your computer.', [['Reset demo', run, 'bt--bad'], ['Cancel', () => {}]]);
    }
    app.clear = () => {
      closeAny();
      if (views[at.view].close) views[at.view].close(app, at);
      trail = []; recent = []; folds = {}; drawer = false; sideOpen = true;
      at = Object.assign({}, options.start); app.dirty = null; app.hint('');
      render(true, { still: true });
    };
    app.write = (kind, title) => go('editor', { kind: kind || 'note', title });
    function trashItem(item) {
      const entry = lib.trash(item.path);
      toast(`Moved “${item.title}” to the trash`, 'Undo', () => lib.restore(entry.file));
    }
    function pinItem(item) {
      lib.pin(item.path, !item.pinned);
      toast(item.pinned ? `Unpinned “${item.title}”` : `Pinned “${item.title}” to the top`);
    }
    // The file of an item as it is on the disk, or the whole folder.
    app.disk = path => {
      const list = h('ul', { class: 'disk__list' }), body = h('div', { class: 'disk__file' });
      const files = () => lib.all().map(item => ({ path: item.path, text: item.text })).concat(lib.exports(), lib.trashed().map(entry => ({ path: '.trash/' + entry.file, text: entry.item.text }))).sort((a, b) => a.path.localeCompare(b.path));
      const pick = file => {
        [...list.querySelectorAll('button')].forEach(node => node.setAttribute('aria-pressed', String(node.dataset.path === file.path)));
        body.replaceChildren(h('div', { class: 'disk__bar' }, h('code', { text: file.path }),
          iconButton('copy', 'Copy the file', async () => toast(await copyText(file.text) ? 'File copied' : 'Your browser did not allow copying')),
          iconButton('download', 'Download the file', () => download(file.path.split('/').pop(), file.text, /svg$/.test(file.path) ? 'image/svg+xml' : 'text/markdown'))),
        h('pre', { tabindex: '0', text: file.text }));
      };
      let folder = '';
      files().forEach(file => {
        const dir = file.path.replace(/[^/]+$/, '');
        if (dir !== folder) list.append(h('li', { class: 'disk__dir' }, ic('folder'), folder = dir));
        list.append(h('li', null, h('button', { type: 'button', 'data-path': file.path, onclick: () => pick(file), text: file.path.split('/').pop() })));
      });
      panel('Documents/ResearchHub', h('div', { class: 'disk' }, list, body), 'panel--wide');
      pick(files().find(file => file.path === path) || files().find(file => file.path.startsWith('notes/')) || files()[0]);
    };
    app.export = item => { const out = lib.export(item.path); toast(`Exported to ${out.path} with ${some(out.linked, 'linked item')}`, 'Show file', () => app.disk(out.path)); };
    app.shortcuts = () => {
      const rows = [['Anywhere', [[MOD + 'K', 'Find or run anything'], ['/', 'Search the library'], ['N', 'New note'], ['D', 'New sketch'], [MOD + '\\', 'Show or hide the sidebar'], ['?', 'This list'], ['Esc', 'Close, or go back']]],
        ['In the library', [['↑ ↓', 'Move'], ['Enter', 'Open'], ['E', 'Edit'], ['P', 'Pin or unpin'], ['Delete', 'Move to the trash']]],
        ['In a note', [['E', 'Edit'], ['F', 'Focus mode'], ['S', 'Auto-scroll in focus mode']]],
        ['While writing', [[MOD + 'S', 'Save'], [MOD + 'Enter', 'Save and close'], [MOD + 'B', 'Bold'], [MOD + 'I', 'Italic'], ['[[', 'Link another item']]],
        ['While drawing', [['V P L', 'Select, pen, line'], ['R O A', 'Box, circle, arrow'], ['T E', 'Text, eraser'], [MOD + 'Z', 'Undo'], [MOD + 'S', 'Save']]]];
      panel('Keyboard shortcuts', h('div', { class: 'keylist' }, rows.map(group => h('section', null, h('h4', { text: group[0] }), h('dl', null, group[1].map(row => h('div', null, h('dt', null, kbd(row[0])), h('dd', { text: row[1] })))))),
        h('p', { class: 'sm', text: `Click the window first. The app also has ${MOD}N and ${MOD}D; a browser keeps those for itself, so the demo uses the single letters.` })), 'panel--wide');
    };

    // ---- The palette

    app.palette = (query, typed) => {
      const commands = () => [
        ['compose', 'New note', () => app.write('note'), 'N'], ['chat', 'New chat', () => app.write('chat')], ['source', 'New source', () => app.write('source')], ['sketch', 'New sketch', () => go('studio'), 'D'],
        ['home', 'Go to Home', () => go('home')], ['books', 'Go to Library', () => go('library'), '/'], ['hash', 'Go to Topics', () => go('topics')], ['pencilLine', 'Go to Sketchbook', () => go('sketchbook')], ['question', 'Go to Open questions', () => go('questions')], ['trash', 'Go to Trash', () => go('trash')], ['gear', 'Go to Settings', () => go('settings')],
        ['sidebar', 'Toggle sidebar', toggleSide, MOD + '\\'], ['keyboard', 'Keyboard shortcuts', app.shortcuts, '?'],
        ...THEMES.map(theme => ['palette', 'Theme: ' + theme[1], () => setTheme(theme[0]), prefs.theme === theme[0] ? 'Current' : '']), ['undo', 'Reset the sample library', resetSample]
      ];
      let rows = [], on = 0;
      const id = 'pal' + apps.indexOf(app), list = h('div', { class: 'pal__list', role: 'listbox', id, 'aria-label': 'Results' });
      const input = h('input', { type: 'text', class: 'pal__in', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': id, 'aria-autocomplete': 'list', 'aria-label': 'Search items, or type > for commands', placeholder: 'Search items, or type > for commands', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go' });
      const mark = n => {
        on = rows.length ? (n + rows.length) % rows.length : 0;
        rows.forEach((row, i) => row.node.setAttribute('aria-selected', String(i === on)));
        if (rows[on]) { input.setAttribute('aria-activedescendant', rows[on].node.id); if (list.offsetParent) { const r = rows[on].node; if (r.offsetTop < list.scrollTop) list.scrollTop = r.offsetTop - 34; else if (r.offsetTop + r.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = r.offsetTop + r.offsetHeight - list.clientHeight; } }
        else input.removeAttribute('aria-activedescendant');
      };
      const add = (icon, title, note, end, run) => {
        const i = rows.length, node = h('div', { role: 'option', id: `${id}-${i}`, class: 'pal__row', onclick: () => { closeAny(); run(); }, onpointermove: () => { if (on !== i) mark(i); } }, ic(icon), h('div', null, title, note), end && h('small', { text: end }));
        rows.push({ node, run });
        list.append(node);
      };
      const caps = text => list.append(h('p', { class: 'caps', text }));
      const fill = () => {
        const q = input.value, bare = q.slice(1).trim().toLowerCase();
        rows = [];
        list.replaceChildren();
        const orders = want => commands().filter(c => want.split(/\s+/).every(word => c[1].toLowerCase().includes(word)));
        if (q[0] === '>') { caps('Commands'); orders(bare).forEach(c => add(c[0], c[1], null, c[3], c[2])); }
        else if (q[0] === '#' && !q.includes(' ')) { caps('Tags'); lib.topics().filter(t => t[0].startsWith(bare)).forEach(t => add('hash', t[0], null, some(t[1], 'item'), () => go('library', { tag: t[0] }))); }
        else if (q[0] === '?') { closeAny(); app.shortcuts(); return; }
        else {
          const hits = lib.search(q).slice(0, q.trim() ? 7 : 5), asked = q.trim();
          if (hits.length) caps(asked ? 'Items' : 'Latest');
          hits.forEach(hit => add(hit.item.kind, marked('span', '', hit.item.title, asked), hit.snippet && marked('p', '', hit.snippet, asked), NAMES[hit.item.kind], () => { open(hit.item, asked ? { find: asked } : null); if (asked) did('find', app); }));
          const found = orders(asked.toLowerCase()).slice(0, asked ? 4 : 6);
          if (found.length) { caps('Commands'); found.forEach(c => add(c[0], c[1], null, c[3], c[2])); }
          if (asked && !hits.length) add('compose', `Write a note called “${asked}”`, null, 'New', () => app.write('note', asked));
        }
        if (!rows.length) list.append(h('p', { class: 'none', text: `${q[0] === '#' ? 'No tags' : 'No commands'} match “${bare}”.` }));
        mark(0);
      };
      input.addEventListener('input', fill);
      input.addEventListener('keydown', event => {
        if (event.isComposing) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); mark(on + (event.key === 'ArrowDown' ? 1 : -1)); }
        else if (event.key === 'Enter' && rows[on]) { event.preventDefault(); event.stopPropagation(); const run = rows[on].run; closeAny(); run(); }
      });
      show(h('div', { class: 'card pal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Search' }, h('div', { class: 'pal__top' }, ic('search'), input), list, h('p', { class: 'pal__foot' }, h('span', null, kbd('Enter'), 'Open'), h('span', null, kbd('Esc'), 'Close'), h('span', null, kbd('>'), 'commands'), h('span', null, kbd('#'), 'tags'))), { className: 'is-palette' });
      // The page can type a search for the visitor, letter by letter.
      if (typed && !calm()) {
        let i = 0;
        const step = () => { if (!input.isConnected || input.value !== query.slice(0, i)) return; input.value = query.slice(0, ++i); fill(); if (i < query.length) setTimeout(step, 55); };
        fill();
        setTimeout(step, 250);
      } else { input.value = query || ''; fill(); }
    };

    // ---- Keys, only while the window has the focus

    frame.addEventListener('keydown', event => {
      const mod = event.metaKey || event.ctrlKey, key = event.key, low = key.toLowerCase(), v = views[at.view];
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName);
      const take = run => { event.preventDefault(); run(); };
      if (event.isComposing) return;
      if (key === 'Escape') {
        if (closeOver) return take(closeAny);
        if (drawer && app.narrow) return take(toggleSide);
        if (v.keys && v.keys(app, at, event, typing)) return event.preventDefault();
        if (!v.root) return take(back);
        return;
      }
      if (mod && !event.altKey && (low === 'k' || low === 'p' && !event.shiftKey)) return take(() => closeOver ? closeAny() : app.palette());
      if (closeOver) return;
      if (mod && key === '\\') return take(toggleSide);
      if (mod && key === ',') return take(() => go('settings'));
      if (v.keys && v.keys(app, at, event, typing)) return event.preventDefault();
      if (mod || event.altKey || typing) return;
      if (key === '/') take(() => { if (at.view === 'library') { const box = view.querySelector('input'); if (box) box.focus(); } else go('library', { search: true }); });
      else if (low === 'n') take(() => app.write('note'));
      else if (low === 'd') take(() => go('studio'));
      else if (key === '?') take(app.shortcuts);
      else if (/^[1-5]$/.test(key)) take(() => [() => go('home'), () => go('library'), () => app.write('note'), () => go('studio'), () => go('sketchbook')][key - 1]());
    });

    // ---- Files dropped on the window

    let depth = 0;
    const carries = event => event.dataTransfer && [...event.dataTransfer.types].includes('Files');
    frame.addEventListener('dragenter', event => { if (carries(event)) { event.preventDefault(); depth++; drop.hidden = false; } });
    frame.addEventListener('dragover', event => { if (carries(event)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } });
    frame.addEventListener('dragleave', event => { if (carries(event) && --depth <= 0) { depth = 0; drop.hidden = true; } });
    frame.addEventListener('drop', event => { if (!carries(event)) return; event.preventDefault(); depth = 0; drop.hidden = true; app.bring([...event.dataTransfer.files]); });
    app.bring = async list => {
      const good = list.filter(file => /\.(md|markdown|txt|svg)$/i.test(file.name) && file.size < 5e5).slice(0, 20), made = [];
      for (const file of good) {
        const text = await file.text(), name = file.name.replace(/\.\w+$/, '');
        if (/svg$/i.test(file.name)) { if (/<svg[\s>]/i.test(text)) made.push(lib.create({ kind: 'sketch', title: name, svg: text })); continue; }
        const read = lib.parseFile('notes/' + name, text);
        made.push(lib.create({ kind: read.kind === 'sketch' ? 'note' : read.kind, title: /^(---|#\s)/.test(text.trim()) ? read.title : name, body: read.body, tags: read.tags, sources: read.sources }));
      }
      if (!made.length) return toast('Nothing added. The library takes .md, .txt and .svg files.');
      const skipped = list.length - made.length;
      leave(() => { go('library'); toast(`${some(made.length, 'file')} added${skipped ? `, ${skipped} left out` : ''}`, 'Show', () => made.length === 1 ? open(made[0]) : app.disk(made[0].path)); });
    };

    // ---- Start

    Object.assign(app, { frame, view, go, back, open, ask, menu, panel, toast, pinItem, trashItem, resetSample, close: closeAny, redrawTop: drawTop, at: () => at, focus: () => frame.contains(document.activeElement) || view.focus({ preventScroll: true }), setSide: on => { sideOpen = on; app.refresh(); } });
    host.replaceChildren(frame);
    const measure = () => { const narrow = host.clientWidth < 760; app.tight = host.clientWidth < 1000; if (narrow !== app.narrow) { app.narrow = narrow; drawer = false; render(false); } };
    app.narrow = host.clientWidth < 760;
    app.tight = host.clientWidth < 1000;
    if (window.ResizeObserver) new ResizeObserver(measure).observe(host);
    apps.push(app);
    lib.on(event => {
      if (event.from && event.from !== event.path) { recent = recent.map(path => path === event.from ? event.path : path); trail.forEach(place => { if (place.path === event.from) place.path = event.path; }); if (at.path === event.from) at.path = event.path; }
      const v = views[at.view];
      if (v.heard) v.heard(app, at, event);
      render(false);
    });
    render(true, { still: true });
    return app;
  }

  window.Rehub = { lib, sketch, apps, views, prefs, THEMES, FONTS, NAMES, PLURAL, MOD, h, ic, iconButton, button, kbd, some, meta, bucket, shortDate, longDate, MONTHS, dayOf, marked, light, markdown, drawing, dataUrl, copyText, download, setTheme, setReading, did, calm, mount };
})();
