import { useState } from 'react'

export default function LandmarkPhoto({ landmark }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="landmark landmark--photo">
      {failed ? (
        <span className="landmark__emoji" aria-hidden="true">
          {landmark.emoji}
        </span>
      ) : (
        <img
          className="landmark__photo"
          src={landmark.image}
          alt={landmark.name}
          loading="eager"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
      <span className="landmark__caption">
        <span className="landmark__name">{landmark.name}</span>
      </span>
    </div>
  )
}
