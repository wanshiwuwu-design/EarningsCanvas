"""Read only the requested CIK entries from the SEC nightly companyfacts archive."""
from pathlib import Path
from urllib.request import Request,urlopen
import io, os, shutil, zipfile, tempfile, json, time
url='https://www.sec.gov/Archives/edgar/daily-index/xbrl/companyfacts.zip'
def request(range_header):
    time.sleep(.45)
    return urlopen(Request(url, headers={'User-Agent':os.environ['SEC_USER_AGENT'],
                'Range':'bytes='+range_header,'Accept-Encoding':'identity'}),timeout=100)
class Archive(io.RawIOBase):
    def __init__(self,r):
        self.pos=0
        self.length=int(r.headers['Content-Range'].split('/')[-1])
        self.offset=int(r.headers['Content-Range'].split(' ')[1].split('-')[0])
        self.tail=r.read()
        self.cache=b''
        self.start=0
    def seekable(self):return True
    def tell(self):return self.pos
    def seek(self,offset,whence=0):
        self.pos=offset+[0,self.pos,self.length][whence]
        return self.pos
    def read(self,n=-1):
        end=self.length if n<0 else min(self.pos+n,self.length)
        if self.pos>=end:return b''
        if self.pos>=self.offset:
            b=self.tail[self.pos-self.offset:end-self.offset]
        else:
            if not self.start<=self.pos<=end<=self.start+len(self.cache):
                self.start=self.pos
                with request(str(self.pos)+'-'+str(min(self.length-1,max(end,self.pos+650000)-1))) as r:
                    if r.status!=206: raise ValueError('SEC did not return a range')
                    self.cache=r.read()
            b=self.cache[self.pos-self.start:end-self.start]
        self.pos+=len(b)
        return b
def extract(stream):
    with zipfile.ZipFile(stream) as z:
        companies=json.loads(Path('app/annual-financials.json').read_text())['companies']
        for k,c in companies.items():
            if k=='tsm': continue
            name='CIK'+c['cik']+'.json'
            if z.getinfo(name).file_size>120000000: raise ValueError(name)
            Path(os.environ['BULK_DIR'],name).write_bytes(z.read(name))
if __name__=='__main__':
    with request('-4194304') as r:
        if r.status==206:extract(Archive(r))
        elif r.status==200:
            with tempfile.TemporaryFile() as f:
                shutil.copyfileobj(r,f)
                extract(f)
        else:raise IOError(r.status)
