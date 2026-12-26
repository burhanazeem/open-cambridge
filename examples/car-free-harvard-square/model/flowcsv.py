"""Writes flows.csv for the repository from final.json."""
import json,csv,sys
R=sys.argv[1] if len(sys.argv)>1 else '.'
F=json.load(open(R+'/data5/final.json' if len(sys.argv)<2 else R+'/final.json'))
w=csv.writer(open((R if len(sys.argv)<2 else '/tmp')+'/flows.csv','w',newline=''),lineterminator='\n')
w.writerow('street,direction,peak,rough_limit_per_hour,today,brattle_block_only,outline,outline_buses_in_tunnel,outline_church_st_open,garden_st_corner_closed_too,tunnel_option_low,tunnel_option_high'.split(','))
for f in F['flows']:
    for p,n in(('am','morning'),('pm','evening')): w.writerow([f['n'],f['d'],n,f['cap']]+f[p]+[f[p+'lo'][3],f[p+'hi'][3]])
