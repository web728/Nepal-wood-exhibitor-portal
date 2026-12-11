import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDriveLink } from '../../src/lib/drive-links.ts';
test('Drive links accept valid file and folder sharing URLs and optional blanks',()=>{
 for(const link of ['', 'https://drive.google.com/file/d/abc_123/view?usp=sharing','https://drive.google.com/drive/folders/abc-123','https://drive.google.com/drive/u/0/folders/abc','https://drive.google.com/open?id=abc']) assert.equal(isDriveLink(link),true,link);
});
test('Drive links reject spoofed hosts, unsafe protocols, credentials and arbitrary websites',()=>{
 for(const link of ['javascript:alert(1)','http://drive.google.com/file/d/abc','https://drive.google.com.evil.test/file/d/abc','https://evil.test/file/d/abc','https://attacker@drive.google.com/file/d/abc','https://drive.google.com/','https://drive.google.com:8080/file/d/abc']) assert.equal(isDriveLink(link),false,link);
});
