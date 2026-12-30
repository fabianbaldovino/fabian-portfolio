// Testa firestore.rules contra os emuladores do Firebase (Auth 9099, Firestore 8080).
// Uso: npx firebase-tools@14 emulators:start --only auth,firestore --project fabian-area-do-cliente
//      node scripts/test-firestore-rules.mjs
// Apaga todos os dados DOS EMULADORES antes de rodar. Nunca aponta para o projeto real.
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, updateDoc, deleteDoc, addDoc, collection, serverTimestamp, getDocs, query, where } from "firebase/firestore";
const P="fabian-area-do-cliente", A="http://127.0.0.1:9099";
const cfg={apiKey:"fake",projectId:P,authDomain:"x"};
async function owner(path, body){ const r=await fetch(`${A}/identitytoolkit.googleapis.com/v1/${path}`,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer owner"},body:JSON.stringify(body)}); return r.json(); }
await fetch(`${A}/emulator/v1/projects/${P}/accounts`,{method:"DELETE"});
await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${P}/databases/(default)/documents`,{method:"DELETE"});
function mk(name){ const app=initializeApp(cfg,name); const a=getAuth(app); connectAuthEmulator(a,A,{disableWarnings:true}); const d=getFirestore(app); connectFirestoreEmulator(d,"127.0.0.1",8080); return {a,d}; }
const ad=mk("admin"), c1=mk("c1"), c2=mk("c2"), fake=mk("fake");
const adm=await createUserWithEmailAndPassword(ad.a,"contato@fabian.art.br","senha123");
let ok=0, bad=0; const t=async(name,p,expect)=>{ try{ await p; if(expect){ok++;console.log("ok  ",name)} else {bad++;console.log("FAIL (permitido e não devia)",name)} } catch(e){ if(!expect){ok++;console.log("ok  ",name,"(negado)")} else {bad++;console.log("FAIL",name,e.code||e.message)} } };
// admin unverified cannot write
await t("admin sem confirmar não escreve", setDoc(doc(ad.d,"clients","x"),{a:1}), false);
await owner("accounts:update",{localId:adm.user.uid,emailVerified:true});
await signInWithEmailAndPassword(ad.a,"contato@fabian.art.br","senha123"); await ad.a.currentUser.getIdToken(true);
const u1=await createUserWithEmailAndPassword(c1.a,"ana@c1.test","senha123");
const u2=await createUserWithEmailAndPassword(c2.a,"bia@c2.test","senha123");
const uf=await createUserWithEmailAndPassword(fake.a,"intruso@x.test","senha123");
await t("admin cria cliente", setDoc(doc(ad.d,"clients",u1.user.uid),{company:"C1",contact:"Ana",email:"ana@c1.test"}), true);
await t("admin cria projeto", setDoc(doc(ad.d,"projects","p1"),{clientId:u1.user.uid,title:"Filme",format:"x",contractRounds:1,versions:[{n:1,youtubeId:"a01rHmvCfN4",uploadedAt:"2026-12-30"}],createdAt:serverTimestamp()}), true);
await t("cliente lê o próprio projeto", getDoc(doc(c1.d,"projects","p1")), true);
await t("outro cliente não lê", getDoc(doc(c2.d,"projects","p1")), false);
await t("intruso não lê clientes", getDocs(collection(fake.d,"clients")), false);
await t("cliente lista os próprios projetos", getDocs(query(collection(c1.d,"projects"),where("clientId","==",u1.user.uid))), true);
await t("cliente não lista todos", getDocs(collection(c1.d,"projects")), false);
await t("cliente não muda refações", updateDoc(doc(c1.d,"projects","p1"),{contractRounds:9}), false);
const base={versionN:1,t:4,text:"oi",authorUid:u1.user.uid,authorName:"Ana",at:serverTimestamp()};
await t("cliente comenta na V1", addDoc(collection(c1.d,"projects","p1","comments"),base), true);
await t("cliente não comenta em V2 inexistente", addDoc(collection(c1.d,"projects","p1","comments"),{...base,versionN:2}), false);
await t("cliente não comenta como outro", addDoc(collection(c1.d,"projects","p1","comments"),{...base,authorUid:u2.user.uid}), false);
await t("outro cliente não comenta", addDoc(collection(c2.d,"projects","p1","comments"),{...base,authorUid:u2.user.uid}), false);
await t("nome do autor não pode ser objeto", addDoc(collection(c1.d,"projects","p1","comments"),{...base,authorName:{x:1}}), false);
await t("nome do autor tem limite", addDoc(collection(c1.d,"projects","p1","comments"),{...base,authorName:"a".repeat(121)}), false);
await t("timecode tem teto", addDoc(collection(c1.d,"projects","p1","comments"),{...base,t:86401}), false);
await t("sem decisão não há aviso", setDoc(doc(c1.d,"projects","p1","avisos","1"),{}), false);
const dec={versionN:1,type:"refacao",by:"Ana",byUid:u1.user.uid,at:serverTimestamp(),extra:false};
await t("cliente não decide versão errada", setDoc(doc(c1.d,"projects","p1","decisions","2"),{...dec,versionN:2}), false);
await t("nome na decisão tem limite", setDoc(doc(c1.d,"projects","p1","decisions","1"),{...dec,by:"a".repeat(121)}), false);
await t("nome na decisão não pode ser vazio", setDoc(doc(c1.d,"projects","p1","decisions","1"),{...dec,by:""}), false);
await t("cliente pede refação", setDoc(doc(c1.d,"projects","p1","decisions","1"),dec), true);
await t("cliente não troca a decisão", setDoc(doc(c1.d,"projects","p1","decisions","1"),{...dec,type:"aprovado"}), false);
await t("outro cliente não registra aviso", setDoc(doc(c2.d,"projects","p1","avisos","1"),{}), false);
await t("aviso não aceita conteúdo", setDoc(doc(c1.d,"projects","p1","avisos","1"),{a:1}), false);
await t("cliente registra o aviso uma vez", setDoc(doc(c1.d,"projects","p1","avisos","1"),{}), true);
await t("o mesmo aviso não se repete", setDoc(doc(c1.d,"projects","p1","avisos","1"),{}), false);
await t("cliente não apaga o aviso", deleteDoc(doc(c1.d,"projects","p1","avisos","1")), false);
await t("ninguém apaga decisão (admin)", deleteDoc(doc(ad.d,"projects","p1","decisions","1")), false);
await t("cliente não comenta depois de enviar", addDoc(collection(c1.d,"projects","p1","comments"),base), false);
await t("admin marca comentário feito", getDocs(collection(ad.d,"projects","p1","comments")).then(s=>updateDoc(s.docs[0].ref,{done:true})), true);
await t("cliente não marca feito", getDocs(collection(c1.d,"projects","p1","comments")).then(s=>updateDoc(s.docs[0].ref,{done:false})), false);
await t("admin não reescreve comentário do cliente", getDocs(collection(ad.d,"projects","p1","comments")).then(s=>updateDoc(s.docs[0].ref,{text:"outro"})), false);
await t("feito precisa ser verdadeiro ou falso", getDocs(collection(ad.d,"projects","p1","comments")).then(s=>updateDoc(s.docs[0].ref,{done:"sim"})), false);
await t("projeto não fica sem versão", updateDoc(doc(ad.d,"projects","p1"),{versions:[]}), false);
await t("projeto não nasce sem versão", setDoc(doc(ad.d,"projects","p0"),{clientId:u1.user.uid,title:"x",versions:[]}), false);
await t("admin publica V2", updateDoc(doc(ad.d,"projects","p1"),{versions:[{n:1,youtubeId:"a",uploadedAt:"x"},{n:2,youtubeId:"b",uploadedAt:"y"}]}), true);
await t("cliente comenta na V2", addDoc(collection(c1.d,"projects","p1","comments"),{...base,versionN:2}), true);
await t("cliente aprova V2", setDoc(doc(c1.d,"projects","p1","decisions","2"),{...dec,versionN:2,type:"aprovado"}), true);
console.log(`\n${ok} ok, ${bad} falhas`); process.exit(bad ? 1 : 0);
