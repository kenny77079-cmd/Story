# python3 unsrc.py src.bin 輸出資料夾
import sys,io,lzma,tarfile,getpass,os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
b=open(sys.argv[1],'rb').read()
pw=os.environ.get('RGPW') or getpass.getpass('密碼：')
k=PBKDF2HMAC(algorithm=hashes.SHA256(),length=32,salt=b[4:20],iterations=200000).derive(pw.strip().encode())
p=AESGCM(k).decrypt(b[20:32],b[32:],None)
tarfile.open(fileobj=io.BytesIO(lzma.decompress(p[4:]))).extractall(sys.argv[2])
print('解開了')
