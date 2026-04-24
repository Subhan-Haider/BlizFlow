
const fs = require('fs');
const content = fs.readFileSync('src/app/(app)/inventory/page.tsx', 'utf8');

let tags = [];
let regex = /<(\/?[a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
let match;

while ((match = regex.exec(content)) !== null) {
    let tag = match[1];
    
    // Ignore common TS generics and types
    if (['string', 'number', 'boolean', 'any', 'any[]', 'string[]', 'number[]', 'HTMLInputElement', 'Event', 'React'].includes(tag)) continue;
    if (tag === 'p' && !match[0].includes('<p ')) {
         // This is a bit weak but helps avoid some false positives
    }

    let lineNumber = content.substring(0, match.index).split('\n').length;
    
    if (tag.startsWith('/')) {
        let closing = tag.substring(1);
        if (tags.length === 0) {
            console.log("Stray closing tag: </" + closing + "> at line " + lineNumber);
        } else {
            let openingObj = tags.pop();
            if (openingObj.tag !== closing) {
                console.log("Mismatch: <" + openingObj.tag + "> (line " + openingObj.line + ") closed by </" + closing + "> at line " + lineNumber);
            }
        }
    } else {
        // Ignore self-closing tags
        if (!match[0].endsWith('/>') && !['img', 'input', 'br', 'hr', 'link', 'meta'].includes(tag.toLowerCase())) {
            tags.push({tag: tag, line: lineNumber});
        }
    }
}

if (tags.length > 0) {
    console.log("Unclosed tags: " + tags.map(t => `<${t.tag}> (line ${t.line})`).join(", "));
} else {
    console.log("Tags are balanced!");
}


let braces = 0;
for (let i = 0; i < content.length; i++) {
    if (content[i] === '{') braces++;
    if (content[i] === '}') braces--;
}
console.log("Braces balance: " + braces);

let parens = 0;
for (let i = 0; i < content.length; i++) {
    if (content[i] === '(') parens++;
    if (content[i] === ')') parens--;
}
console.log("Parens balance: " + parens);
