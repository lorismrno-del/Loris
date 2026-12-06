set -e
cd /home/claude/islamisches_dilemma
export WBASE=/home/claude/islamisches_dilemma WBEL=/home/claude/islamisches_dilemma/belege WSCENES=scenes_dil NOSUB=1
N=$(python3 -c "
import sys;sys.path.insert(0,'/home/claude/weissyt/lang');sys.path.insert(0,'/home/claude/islamisches_dilemma')
import scenes_dil as S;print(int(S.END*50))")
echo "frames $N"
P=12; STEP=$(( (N+P-1)/P )); : > parts.txt
for i in $(seq 0 $((P-1))); do
  A=$((i*STEP)); B=$(( (i+1)*STEP )); [ $B -gt $N ] && B=$N
  if [ ! -f part$i.mp4 ]; then
    rm -rf frames; python3 /home/claude/weissyt/lang/render.py $A $B > /dev/null
    ffmpeg -v error -y -framerate 50 -start_number $A -i frames/f_%05d.png -frames:v $((B-A)) -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p part$i.tmp.mp4 && mv part$i.tmp.mp4 part$i.mp4
    echo "PART $i done $(date +%H:%M)"
  fi
  echo "file part$i.mp4" >> parts.txt
done
rm -rf frames
ffmpeg -v error -y -f concat -safe 0 -i parts.txt -i voice_final.wav -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest main_nosub.mp4
ffmpeg -v error -y -i /home/claude/weissyt/lang/intro_weiss50.mp4 -i salam_start.mp4 -i main_nosub.mp4 -filter_complex "[0:v][0:a][1:v][1:a][2:v][2:a]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -r 50 -c:a aac -b:a 192k -ar 48000 -movflags +faststart Islamisches_Dilemma_YouTube.mp4
echo FERTIG
