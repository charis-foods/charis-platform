export const reloaded = 'Another admin changed this while you had it open. Their values are shown now. Nothing was saved. Make your change again if you still need it.'
export const naira = (kobo: number | null): string => (kobo === null ? '' : `${String(Math.floor(kobo / 100))}${kobo % 100 === 0 ? '' : `.${String(kobo % 100).padStart(2, '0')}`}`)
