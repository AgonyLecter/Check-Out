# Costruisce www/sfx/ dai suoni esterni scaricati in sfxsrc/ (vedi tools/sounds.txt per fonti e licenze)
import subprocess, json, os, shutil
SRC='sfxsrc/'; OUT='www/sfx/'
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
H='x_Horror_Sound_Library_Horror_Sound_Library_Mp3_'; W='x_100-CC0-wood-metal-SFX_'; D='x_qubodup-DoorSet_qubodup-DoorSet_ogg_qubodup-'
MAN={}
def one(key, src, ss=0, t=None, vol=1.0, rate=1.0, fi=0.0, fo=0.04, loop=False, br='80k'):
    af=[]
    if rate!=1.0: af.append(f'asetrate=32000*{rate},aresample=32000')
    if vol!=1.0: af.append(f'volume={vol}')
    if fi: af.append(f'afade=t=in:d={fi}')
    dur=t
    if dur and fo: af.append(f'afade=t=out:st={max(0,dur/rate-fo)}:d={fo}')
    cmd=['ffmpeg','-v','error','-y','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',SRC+src,'-ac','1','-ar','32000']+(['-af',','.join(af)] if af else [])+['-b:a',br,OUT+key+'.mp3']
    subprocess.run(cmd,check=True); MAN[key]={'f':key+'.mp3'}
# ambiente
one('rain','Dark_Rainy_Night_ambience_.mp3',ss=20,t=75,fi=1,fo=1,br='64k')
one('window_rain','rain_on_window_loop.mp3',br='64k')
one('thunder','rain-thunder.mp3',ss=21.6,t=9,fi=.05,fo=2)
one('drone','ambient_horror.mp3',br='64k')
one('tension','evil.mp3',ss=0,t=40,fo=2,br='64k')
one('amb_hum',H+'Ambience_MonstersBelly_00.mp3',t=40,fi=1,fo=1,vol=.7,br='64k')
one('hell',H+'Ambience_Hell_01.mp3',t=14,fi=.5,fo=2,br='64k')
one('drip',H+'Blood_Dripping_Loop_01.mp3',br='64k')
one('musicbox','x_4_music_box_tracks_ogg_musicbox1_spooky_waltz.mp3',t=64,fo=3,br='64k')
# porte
for i,n in enumerate([1,3,5,7]): one(f'door_open{i+1}',D+f'DoorOpen0{n}.mp3')
for i,n in enumerate([1,4,6,9]): one(f'door_close{i+1}',D+f'DoorClose{n:02d}.mp3')
one('door_creak','creaky_door_hinge.mp3',ss=.2,t=2.1)
one('door_creak2','creaky_door_hinge.mp3',ss=2.35,t=1.9)
one('slam',W+'wood_slam_02.mp3',vol=1.3); one('slam2',W+'wood_slam_04.mp3',vol=1.3)
one('locked',W+'keys_03.mp3'); one('lock_rattle',W+'misc_05.mp3')
one('metal_open',W+'metal_open_01.mp3'); one('metal_close',W+'metal_close_01.mp3'); one('metal_hit',W+'metal_slam_01.mp3')
# pavimento che scricchiola, passi
one('creak1',W+'wood_squeak_01.mp3'); one('creak2',W+'wood_squeak_02.mp3'); one('creak3',W+'wood_cracking_02.mp3',vol=.7)
for i,s in enumerate([.12,.62,1.15,1.66,2.17,2.71]): one(f'step_wood{i+1}','steps_in_wood_floor.mp3',ss=s,t=.42,fo=.12)
for i,n in enumerate(['1','2','33','4']): one(f'step_tile{i+1}',f'x_footsteps_footsteps_step_lth{n}.mp3')
for i in range(4): one(f'step_soft{i+1}',f'x_footsteps_footsteps_step_cloth{i+1}.mp3')
# lavoro
one('glass','glass_breaking.mp3'); one('glass_small','glass_breaking.mp3',ss=.25,t=.45,vol=.6,rate=1.2)
one('fall',W+'wood_falling_03.mp3'); one('bodyfall',W+'wood_falling_05.mp3',vol=1.2,rate=.8)
one('squelch','squish_01.mp3'); one('squelch2','squish_03.mp3')
for i in range(3): one(f'drip{i+1}',H+f'Bloop_Drip_Blood_Drip_0{i}.mp3')
# la Signora e gli ospiti
for i,n in enumerate([1,2,4,6]): one(f'eat{i+1}',f'x_crunch_-_tito_crunch.{n}.mp3',rate=.85)
for i,n in enumerate([1,3,5]): one(f'splat{i+1}',f'x_independent_nu_ljudbank-wet_squish_slurp_impacts_impsplat_impactsplat0{n}.mp3.mp3')
for i in range(4): one(f'bone{i+1}',H+f'Bonecrack_0{i}.mp3')
one('bite',H+'Stab_Knife_01.mp3',vol=1.3)
for i,(ss,t) in enumerate([(0.05,1.2),(1.78,1.3),(3.4,1.5),(5.2,1.4)]): one(f'scr_f{i+1}','screams.mp3',ss=ss,t=t,fo=.2)
one('scr_f5','female_scream_1.mp3')
for i in range(3): one(f'scr_m{i+1}',H+f'Scream_Male_0{i}.mp3')
for i,n in enumerate([2,4,5]): one(f'screech{i+1}',H+f'Monster_0{n}.mp3',rate=1.18)
for i,n in enumerate([0,2,4]): one(f'growl{i+1}',H+f'Zombie_0{n}.mp3',rate=.8)
one('sbreath',H+'Zombie_03.mp3',rate=.7,vol=.8)
one('laugh',H+'Laugh_Evil_01.mp3',rate=.9)
one('jump1',H+'Monster_00.mp3',rate=1.1,vol=1.3)
for i,n in enumerate([0,3,8,13]): one(f'pbreath{i+1}',H+f'Breath_Scared_Breath_Scared_{n:02d}.mp3')
one('gasp',H+'Breath_Scared_Breath_Scared_05.mp3',vol=1.2)
one('hello','h-hello.mp3')
for i in range(4): one(f'tick{i+1}',f'x_ticks_ticking_clock_-_tick{i+1}.mp3')
one('keys',W+'keys_05.mp3')
# --- Casa di Zucchero: voce della strega e gore ---
one('cackle','witch_cackle-1.mp3',rate=.92,vol=1.2)
one('laugh2','laugh-evil-1.mp3',rate=.85)
segs=[(0,2.8),(4.2,2.4),(7.5,2.2),(10.9,1.25),(12.9,1.5),(15.4,2.3),(18.7,2.2),(21.7,3.2),(25.8,3.4),(29.9,2.4)]
for i,(a,d) in enumerate(segs): one(f'maniac{i+1}','maniacal_laughter_pack_1.mp3',ss=a,t=d,rate=.88,fo=.15)
one('squish1','squish_01.mp3',rate=.8); one('squish2','squish_03.mp3',rate=.75); one('squish3','squish_05.mp3',rate=.7)
one('splatbig','squishsplat_impact.mp3',rate=.7,vol=1.3)
one('chase','CrEEP.mp3',t=60,fo=2,br='64k')
one('creepy','creepyloop-v2.mp3',br='64k')
one('freezer','freezer.mp3',br='64k')
json.dump(MAN,open(OUT+'manifest.json','w'),indent=0)
print(len(MAN),'suoni')
