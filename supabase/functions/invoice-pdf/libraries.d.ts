declare module 'pdf-lib/dist/pdf-lib.min.js' {
  import type * as library from 'pdf-lib'
  const lib: typeof library
  export default lib
}
declare module '@pdf-lib/fontkit/dist/fontkit.umd.min.js' {
  import type fontkit from '@pdf-lib/fontkit'
  const kit: typeof fontkit
  export default kit
}
