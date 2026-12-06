import torch, numpy as np, glob, sys, os, time
from PIL import Image
from spandrel import ModelLoader
torch.set_num_threads(2)
MODEL=sys.argv[1]; files=sys.argv[2:]
m=ModelLoader().load_from_file(MODEL).model.eval()
def run(rgb):
    t=torch.from_numpy(rgb).permute(2,0,1)[None].float()/255
    with torch.no_grad(): o=m(t)
    return (o[0].permute(1,2,0).clamp(0,1).numpy()*255).round().astype(np.uint8)
for f in files:
    t0=time.time()
    im=Image.open(f).convert("RGBA"); A=np.array(im)
    a=A[:,:,3:4].astype(float)/255
    rgb=(A[:,:,:3]*a+255*(1-a)).astype(np.uint8)
    pad=8; rgb=np.pad(rgb,((pad,pad),(pad,pad),(0,0)),mode="edge")
    big=run(rgb)[pad*4:-pad*4,pad*4:-pad*4]
    al=np.array(Image.fromarray(A[:,:,3]).resize((big.shape[1],big.shape[0]),Image.LANCZOS))
    # sharpen alpha edge a little
    al=np.clip((al.astype(float)-128)*1.6+128,0,255).astype(np.uint8)
    af=al[:,:,None].astype(float)/255
    col=np.where(af>0.05,(big.astype(float)-255*(1-af))/np.maximum(af,0.05),big)
    out=Image.fromarray(np.dstack([np.clip(col,0,255).astype(np.uint8),al]),"RGBA")
    out.save(f); print(os.path.basename(f),im.size,"->",out.size,round(time.time()-t0,1),flush=True)
