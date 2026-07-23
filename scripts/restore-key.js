const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');

const key = `"-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCLB8FtJB26+9u7\\nbwG7U584qVGRL6SJ5/ZLg+Ze1Z2yjlEUd0GXmIn+a61Nma27C8h2rwRl5DdrxqxQ\\nD1VyeRMFpuZV8biO0rSjQmyTdLeW9goTe3fIQFHf18Yoc4xc4EV3//fPr+SNHCAv\\nOMHAaFSDulgGfYQFNdLedab16woOnmFwM/c5aHRMqIq8V8tEidrPlWo84K9qPwF8\\n47XUkI//u1jXj4srd42h1TabnZNRXxCddS7bkml4FUKe1Z+uHRPCnkP7QI/Cs38m\\np8DoCHnZlBgfoDvHsvghO7jBNa+vsoxHgTegtkG8X+nLyfFxXH+FnZNTgTaif8Qc\\nwtcj7ZftAgMBAAECggEAH7jLCjVDoFKPgf5zyXNswJ+neAZEF2ApCvVjNo+sfd1p\\nhA8q1OVN1RJp9isCoAsx99x6lyoBeDKaReEdyLL142P/qavvxYyvgRGqluF6czQb\\nu/K/s53zYGzJ7phgth9I0nbBqu5R6l14vXWIhbd4Ux8NLxvr58luXeo/yFwSzR9B\\nekv3py6CIir8udQnocIE8HgtH/VMnLYLSC6YsZ2+u0wKMErFYLRtUmaiJf+7++38\\nM4C9k9TjyNtCGxX7ZE6wnge4WRZa5da2adAVAD18JdgxUQpSgV8OEnkDeMPz18HG\\n+8ruqZpgIu0dCLYBes1YGUOQwspwfasOALP2fNXL2QKBgQC8qGwzBsnjCW5R57/j\\n5doA1XdHu7wy5AugPyEbB9oNRiegSI11pu3lpkzRg/LjBN8hsGycWOMKDbjbgSGX\\nh028LH9C7g/Owv8UGVNkorD5EON8uwq2VdmC8hI5liYn+VgCbqhSSr/+A4l0+LAM\\nfID/z2RZ11YrdSwoai5kec0I2QKBgQC8qFuDWDMKK3VfnV7ZAw7WqzSMLO4wZl0E\\nD8g7EcSBLMGDUXd0vnZeuYGDBTAMttUuIzTedlVhGyvqTh8XoJ8tHc3qzZYJRaEt\\n9F1FM01EZ4/oxpS7o53HP6N+t+MSZM395fIM2jwixPVtWbcYgP369P7dwibAEdXY\\niajJmn77NQKBgCKlu9lTMdikbsJUEYXFPNhSW+msrM+b2hbAAVB5jK5LaBOjv3cQ\\nBTjb5dfEp+LRjjkdsZS1Ll02T/DgMk8l5jzc3zJnjjem0DncvNgKmP3lACJ0J299\\nLMlDs90nmjJVNLidogQa/k+kTqZQ1eQ1KWvRpthpF8Y7arSxa3vAcsthAoGAX4E3\\nOqm2xOo1NB89ucyDgYcQRfok5pmbcwfuTID1IpOerzTZrV8SG2f7uXEx3u3bw8yM\\n4iWzmUIhHC9KLDLjAfr5mGlVEAKQ0uvHH9YVwpBO2P9Wohr1L732rZq3uEMRyPvU\\nak88bDmbKS1mtF/ws0+9ilPUPB2LTWB68vxkVhUCgYEAtTpdkKiFcblOZNN4eGFr\\nnV2WKf5/dTrBz/X1NfKLxCwiC4lr2z+j0vXx6SX1XwXL6RIh9U4vR1de8DvPMCds\\ns2/kx5rA5fFqV/zLdIwH6lNZQGFvEsybq8NSmTVkxFwqf0VJO2VCSA7y/f4qnbYi\\nk6HZEarZGfqrcCa1bb5FrS4=\\n-----END PRIVATE KEY-----"`;

let content = fs.readFileSync(envPath, 'utf8');
content = content.replace(/FIREBASE_PRIVATE_KEY=".*"/g, `FIREBASE_PRIVATE_KEY=${key}`);

fs.writeFileSync(envPath, content);
console.log('Restored private key');
