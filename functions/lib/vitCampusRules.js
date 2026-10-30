"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VIT_STUDENT_EMAIL_DOMAIN = void 0;
exports.isVITStudentEmail = isVITStudentEmail;
exports.VIT_STUDENT_EMAIL_DOMAIN = 'vitstudent.ac.in';
function isVITStudentEmail(value) {
    return typeof value === 'string' &&
        /^[^@\s]+@vitstudent\.ac\.in$/i.test(value.trim());
}
