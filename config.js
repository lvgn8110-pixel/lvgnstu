/* LvgnStu — cấu hình riêng của bạn.
   Bước 3.7 trong README.md: dán cấu hình Firebase của bạn vào chỗ "firebase" bên dưới
   (Firebase → Project settings → General → Your apps → SDK setup and configuration → Config).
   Để trống thì LvgnStu vẫn chạy, nhưng dữ liệu chỉ lưu trên trình duyệt của máy đang dùng. */
window.LVCFG = {
  firebase: {
    apiKey: 'DIEN_apiKey',
    authDomain: 'DIEN.firebaseapp.com',
    projectId: 'DIEN_projectId',
    storageBucket: '',
    messagingSenderId: '',
    appId: 'DIEN_appId'
  },
  // Gmail duy nhất được dùng LvgnStu (phải trùng với email trong firestore.rules)
  allowEmail: 'DIEN_email_cua_ban@gmail.com'
};
