p='quizcli.js'
s=open(p,encoding='utf8',newline='').read()
a="main().then((k) => { process.exitCode = k || 0; }).catch((e) => { console.error(rod(`quizcli: ${e.stack || e.message}`)); process.exitCode = 1; });"
assert s.count(a)==1
s=s.replace(a,"if (require.main === module) "+a+"\nelse module.exports = { cdpOppna, serva, bas, stoppa, sov, MATUTTRYCK, WORLDS };")
open(p,'w',encoding='utf8',newline='').write(s)
