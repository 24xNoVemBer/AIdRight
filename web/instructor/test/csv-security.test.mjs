import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsvCell, generatePracticeRecordCsv, generateResearchCsv } from '../js/csv.js';

test('CSV exports neutralize formula-like text while retaining numeric values', () => {
  const practice = generatePracticeRecordCsv({id:'class', name:'=1+1', students:[{displayName:'  @SUM(1,2)', moduleName:'-2', achievedLevel:-2, remainingErrors:'\t+1'}]});
  assert.match(practice.content, /'(['"]?=1\+1)/);
  assert.ok(practice.content.includes('"\'  @SUM(1,2)"'));
  assert.ok(practice.content.includes("'-2,-2,'\t+1"));
  const research = generateResearchCsv([{type:'Thí điểm – can thiệp',name:'+class',students:[{anonId:'@id',consent:{submitted:true},research:{preTest:-2,postTest:'-2',delayedTest:'\r=2'}}]}]);
  assert.ok(research.content.includes("'@id,Thí điểm – can thiệp,'+class,-2,'-2,\"'\r=2\""));
});

test("CSV protects Unicode formula prefixes, preserves quoting and numeric types", () => {
  for (const marker of ["=", "+", "-", "@", "＝", "＋", "－", "＠"]) {
    assert.equal(escapeCsvCell(`　${marker}1`), `'　${marker}1`);
  }
  assert.equal(escapeCsvCell(-2), "-2");
  assert.equal(escapeCsvCell("Nguyễn, \"A\""), '"Nguyễn, ""A"""');
  assert.equal(escapeCsvCell("\nplain"), `"'\nplain"`);
});
