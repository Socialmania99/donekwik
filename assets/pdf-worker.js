onmessage = ({
  data: {
    input,
    args
  }
}) => {
  let log = [];
  self.Module = {
    noInitialRun: true,
    printErr: s => log.push(s),
    onAbort: () => postMessage({
      error: "The PDF processor stopped."
    }),
    onRuntimeInitialized() {
      try {
        FS.writeFile('/in.pdf', new Uint8Array(input));
        const status = callMain([...args, '/in.pdf', '/out.pdf']);
        if (status !== 0 && status !== 3) throw Error();
        const bytes = FS.readFile('/out.pdf');
        postMessage({
          bytes
        }, [bytes.buffer]);
      } catch {
        postMessage({
          error: /invalid password/i.test(log.join(' ')) ? 'Incorrect PDF password.' : 'Check the input PDF and password.'
        })
      }
    }
  };
  importScripts('qpdf.js')
}
