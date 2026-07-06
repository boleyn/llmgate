export const jsonOk = <T>(data: T, init?: ResponseInit) =>
  Response.json({ code: 200, statusText: '', message: '', data }, init);

export const jsonError = (message: string, status = 500, code = status) =>
  Response.json({ code, statusText: 'error', message, data: null }, { status });
