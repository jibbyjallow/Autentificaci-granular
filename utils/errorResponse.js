/**
 * utils/errorResponse.js
 * -----------------------------------------------------
 * Classe d'error personalitzada amb codi HTTP.
 * Permet llençar errors uniformement i que el middleware
 * d'errors els converteixi en respostes JSON consistents.
 * -----------------------------------------------------
 */

class ErrorResponse extends Error {
  /**
   * @param {string} message  Missatge d'error
   * @param {number} statusCode  Codi HTTP
   * @param {Object} [extra]  Camps addicionals (ex: permission)
   */
  constructor(message, statusCode, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.extra = extra;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

module.exports = ErrorResponse;
