/**
 * All user-facing Hebrew strings, kept in one place.
 */
export const MESSAGES = Object.freeze({
  appTitle: 'IDI-DASA-WALLET',
  appSubtitle: 'הזינו את מספר תעודת הזהות שלכם כדי להוסיף את הכרטיס הדיגיטלי ל-Google Wallet',
  idLabel: 'מספר תעודת זהות',
  idPlaceholder: 'עד 9 ספרות',
  idAccessibilityHint: 'הזינו עד 9 ספרות של מספר תעודת הזהות',
  submitButton: 'הוסף לארנק',
  submitAccessibilityHint: 'שולח את מספר תעודת הזהות לשרת ופותח את Google Wallet',
  footerNote: 'מספר תעודת הזהות משמש אך ורק להפקת הכרטיס ואינו נשמר במכשיר.',

  validation: {
    required: 'יש להזין מספר תעודת זהות',
    digitsOnly: 'מספר תעודת הזהות יכול להכיל ספרות בלבד',
    tooLong: 'מספר תעודת הזהות יכול להכיל עד 9 ספרות',
    allZeros: 'מספר תעודת הזהות אינו תקין',
    checksum: 'מספר תעודת הזהות אינו תקין. בדקו את הספרות ונסו שוב',
  },

  feedback: {
    openingWallet: 'מעבירים אתכם ל-Google Wallet להוספת הכרטיס',
    invalidForm: 'יש לתקן את מספר תעודת הזהות לפני השליחה',
  },

  errors: {
    offline: 'אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב',
    network: 'לא ניתן להתחבר לשרת. בדקו את החיבור לאינטרנט ונסו שוב',
    timeout: 'השרת לא הגיב בזמן. נסו שוב בעוד מספר רגעים',
    badRequest: 'הבקשה שנשלחה אינה תקינה. בדקו את מספר תעודת הזהות ונסו שוב',
    unauthorized: 'אין הרשאה לבצע את הפעולה',
    notFound: 'לא נמצא כרטיס עבור מספר תעודת הזהות שהוזן',
    conflict: 'הכרטיס כבר קיים או שהבקשה מתנגשת עם בקשה קודמת',
    unprocessable: 'השרת לא הצליח לעבד את מספר תעודת הזהות שהוזן',
    tooManyRequests: 'בוצעו יותר מדי ניסיונות. נסו שוב בעוד מספר דקות',
    clientGeneric: 'הבקשה נדחתה על ידי השרת',
    serverUnavailable: 'השירות אינו זמין כרגע. נסו שוב מאוחר יותר',
    serverGeneric: 'אירעה תקלה בשרת. נסו שוב מאוחר יותר',
    invalidJson: 'התקבלה תשובה לא תקינה מהשרת. נסו שוב מאוחר יותר',
    missingUrl: 'תשובת השרת אינה כוללת קישור מאובטח ותקין לארנק',
    invalidConfig: 'הגדרות השרת באפליקציה אינן תקינות. פנו לתמיכה',
    openUrlFailed: 'לא ניתן לפתוח את Google Wallet במכשיר זה',
    unknown: 'אירעה שגיאה בלתי צפויה. נסו שוב',
  },
});

/** Appends the HTTP status code to a message, e.g. "... (קוד 503)". */
export function withStatusCode(message: string, status: number): string {
  return `${message} (קוד ${status})`;
}
