"""Print ground-return profiles at the three modeled outdoor stairs.
python tools/measure-stairs.py --cache /tmp/wellesley-stairs
Uses numpy, scipy, matplotlib and laspy[lazrs], as does build-trees.py.
"""
import argparse
from pathlib import Path
import runpy
import numpy as np

read_ept = runpy.run_path(str(Path(__file__).with_name('build-trees.py')))['ept_points']
profiles = [
    ('Jewett / Academic Quad',(-71,-14.1),(-85.7,-18.8),(-3,59),[2],(35,50)),
    ('East gate',(565.8,-237.6),(559.4,-228.4),(-2,14),[2],(40,50)),
    ('Wang southwest',(-289.56,-129.76),(-295.66,-127.56),(-2,9),[1,2,3,4],(38,42)),
]


def measure(cache):
    for name,start,end,limits,classes,vertical in profiles:
        a,b = np.array(start),np.array(end)
        axis = (b-a)/np.linalg.norm(b-a)
        endpoints = a+np.outer(limits,axis)
        left,top = endpoints.min(axis=0)-3
        right,bottom = endpoints.max(axis=0)+3
        x,z,y,c = read_ept(cache,[left,top,right,bottom],max_depth=10)
        delta = np.column_stack([x-a[0],z-a[1]])
        station = delta@axis
        offset = delta@[-axis[1],axis[0]]
        strip = (abs(offset)<1.2)&np.isin(c,classes)&(y>=vertical[0])&(y<=vertical[1])
        print(f'\n{name}\nstation (m)   n    25%    50%    75% (m NAVD88)')
        for s in np.arange(limits[0],limits[1]+.01,.5):
            observed = y[strip & (abs(station-s)<.25)]
            if len(observed):
                print(f'{s:8.1f} {len(observed):4d}',*(f'{v:6.2f}' for v in np.percentile(observed,[25,50,75])))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,required=True)
    args=parser.parse_args()
    args.cache.mkdir(exist_ok=True,parents=True)
    measure(args.cache)
