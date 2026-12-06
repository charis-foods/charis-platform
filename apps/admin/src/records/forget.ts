export const recordsPrefix = 'charis-records:'

export const forgetRecordRequests = (): void => {
  try {
    Object.keys(localStorage).filter((key) => key.startsWith(recordsPrefix)).forEach((key) => { localStorage.removeItem(key) })
  } catch {
    return
  }
}
