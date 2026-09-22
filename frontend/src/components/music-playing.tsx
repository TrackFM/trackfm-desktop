export default function MusicPlaying() {
  return (
    <div className="flex items-center gap-0.5">
      <span className="animate-bar-left h-4.5 w-1 bg-foreground rounded-2xl" />
      <span className="animate-bar-center h-4.5 w-1 bg-foreground rounded-2xl" />
      <span className="animate-bar-right h-4.5 w-1 bg-foreground rounded-2xl" />
    </div>
  );
}
