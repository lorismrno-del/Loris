# reel_enc.sh P OUT
cd /home/claude/$1
SEGS=$(python3 -c "
import json;c=json.load(open('reel.json'));T=json.load(open('timing.json'))['saetze']
print(';'.join(f'{T[a][\"s\"]-0.25:.3f},{T[b][\"e\"]+0.35:.3f}' for a,b in c['segs']))")
F=""; i=0; L=""
for s in $(echo $SEGS | tr ';' ' '); do a=${s%,*}; b=${s#*,}; F="$F[0:a]atrim=$a:$b,asetpts=N/SR/TB[s$i];"; L="$L[s$i]"; i=$((i+1)); done
ffmpeg -v error -y -i voice.wav -f lavfi -t 5.0 -i anullsrc=r=44100:cl=mono -filter_complex "${F}${L}[1:a]concat=n=$((i+1)):v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" -map "[a]" reel_audio.wav
ffmpeg -v error -y -framerate 50 -i rframes/r_%05d.jpg -i reel_audio.wav -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $2
ls -la $2; ffprobe -v error -show_entries format=duration -of csv=p=0 $2
