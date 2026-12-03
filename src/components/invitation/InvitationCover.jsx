import BloomArtwork from './BloomArtwork';

// An uploaded photo replaces the template artwork; the soft gradient keeps text legible over it.
const photoStyle = (url) => ({
  backgroundImage: `linear-gradient(0deg, rgba(12,12,20,.14), rgba(12,12,20,.04)), url(${JSON.stringify(url)})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});

function CoverArtwork({ coverStyle }) {
  if (coverStyle === 'soft') return <BloomArtwork />;
  return (
    <>
      <i />
      <i />
      <i />
      <i />
      <span className="invite-art-sun" />
    </>
  );
}

export default function InvitationCover({ coverImage, coverStyle, decorative }) {
  return (
    <div
      className={`invite-art cover-${coverStyle || 'default'}`}
      style={coverImage ? photoStyle(coverImage) : undefined}
      aria-hidden="true"
    >
      {!coverImage && decorative && <CoverArtwork coverStyle={coverStyle} />}
    </div>
  );
}
