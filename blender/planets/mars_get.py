import os,sys,numpy as np,rasterio,time
from rasterio.windows import from_bounds
from rasterio.enums import Resampling
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',AWS_NO_SIGN_REQUEST='YES',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MULTIPLEX='YES',GDAL_NUM_THREADS='4')
u,out,W,H=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); b=[float(x) for x in sys.argv[5:9]]
t=time.time()
with rasterio.open('/vsicurl/https://planetarydems.s3.us-west-2.amazonaws.com/'+u) as d:
    print(d.width,d.height,d.bounds,d.crs.to_dict() if d.crs else None,d.overviews(1),d.nodata)
    k=(d.bounds.right-d.bounds.left)/360
    w=from_bounds(b[0]*k,b[1]*k,b[2]*k,b[3]*k,d.transform); a=d.read(1,window=w,out_shape=(H,W),resampling=Resampling.average)
np.save(out,a); print(out,a.dtype,a.min(),a.max(),round(time.time()-t,1))
