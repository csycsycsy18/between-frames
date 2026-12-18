export class MediaImportError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number, options?: ErrorOptions) {
    super('Studio media import: ' + code, options);
    this.code = code;
    this.status = status;
  }
}
