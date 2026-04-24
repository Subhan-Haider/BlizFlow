
const fs = require('fs');
const content = fs.readFileSync('src/app/(app)/inventory/page.tsx', 'utf8');
const lines = content.split('\n');

const blockLines = lines.slice(1338, 1587); // Lines 1339 to 1587 (0-indexed 1338)
const block = blockLines.join('\n');

let tags = [];
let regex = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;
let match;

while ((match = regex.exec(block)) !== null) {
    let fullMatch = match[0];
    let tag = match[1];
    
    if (fullMatch.endsWith('/>')) continue;
    if (['img', 'input', 'br', 'hr', 'link', 'meta'].includes(tag.toLowerCase())) continue;
    
    let lineNumber = block.substring(0, match.index).split('\n').length + 1338;
    
    if (fullMatch.startsWith('</')) {
        if (tags.length === 0) {
            console.log(`Stray closing tag: </${tag}> at line ${lineNumber}`);
        } else {
            let last = tags[tags.length - 1];
            if (last.tag === tag) {
                tags.pop();
            } else {
                console.log(`Mismatch! Expected </${last.tag}> but got </${tag}> at line ${lineNumber}. Opened at ${last.line}`);
                tags.pop(); // recover
            }
        }
    } else {
        tags.push({tag, line: lineNumber, fullMatch});
    }
}

console.log("Remaining unclosed tags:");
tags.forEach(t => console.log(`<${t.tag}> opened at line ${t.line}`));
