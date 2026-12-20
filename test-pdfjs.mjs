import('./node_modules/pdfjs-dist/build/pdf.mjs').then(async (pdfjs) => {
  console.log('Keys:', Object.keys(pdfjs));
  console.log('workerSrc before:', pdfjs.PDFJS?.workerSrc);
  if (pdfjs.PDFJS) {
    pdfjs.PDFJS.workerSrc = new URL('../node_modules/pdfjs-dist/pdf.worker.mjs', import.meta.url).href;
    console.log('workerSrc after:', pdfjs.PDFJS.workerSrc);
  }
}).catch(e => console.error('Error:', e.message, e.stack));
