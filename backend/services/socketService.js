let ioInstance;
const setIO = (io) => { ioInstance = io; };
const emitToUser = (userId, event, payload) => {
  if (ioInstance && userId) ioInstance.to(`user:${String(userId)}`).emit(event, payload);
};
const emitToAdmins = (event, payload) => {
  if (ioInstance) ioInstance.to('role:admin').emit(event, payload);
};
module.exports = { setIO, emitToUser, emitToAdmins };
