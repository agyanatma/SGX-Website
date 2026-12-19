// Halaman isi data. Hanya ada saat `npm run dev`; lihat docs/adr/0001-isi-data-lewat-localhost.md.
/* eslint-disable @next/next/no-img-element */
import { DataForm } from "@/components/kelola/data-form";
import { Field, TwoLanguages } from "@/components/kelola/fields";
import { type Contacts, previewLogo, read, tournamentKey } from "@/lib/kelola/store";
import { type Partner, partnerTypes } from "@/lib/partners";
import type { Profile } from "@/lib/profile";
import type { Tournament } from "@/lib/tournaments";

export const dynamic = "force-dynamic";

const typeLabels = { sponsor: "Sponsor", tempat: "Penyedia tempat", media: "Media", komunitas: "Komunitas", lainnya: "Lainnya" };

// Daftar data yang masih kosong, dihitung dari isi berkas saat halaman dibuka.
function missing(tournaments: Tournament[], partners: Partner[], profile: Profile, contacts: Contacts) {
  const items: { section: string; text: string }[] = [];
  const add = (section: string, text: string) => items.push({ section, text });

  if (!tournaments.some((t) => t.kind === "sgx")) add("turnamen", "Belum ada Turnamen SGX.");
  if (!tournaments.some((t) => t.kind !== "sgx")) add("turnamen", "Belum ada turnamen yang diikuti anggota.");
  for (const t of tournaments) {
    const gaps = [!t.location && "lokasi", !t.about && "keterangan", !t.results && "juara", !t.photos && "foto"].filter(Boolean);
    if (gaps.length) add("turnamen", `${t.name}: ${gaps.join(", ")}.`);
  }
  if (!partners.length) add("mitra", "Belum ada sponsor atau mitra.");
  for (const p of partners) {
    const gaps = [!p.logo && "logo", !p.approved && "izin memajang", !p.support && "bentuk dukungan"].filter(Boolean);
    if (gaps.length) add("mitra", `${p.name}: ${gaps.join(", ")}.`);
  }
  if (!profile.founded) add("profil", "Tahun berdiri.");
  if (!profile.activities) add("profil", "Kegiatan rutin.");
  if (!profile.base) add("profil", "Fungsi alamat (markas atau tempat main).");
  if (!profile.highlight) add("profil", "Hal yang paling dibanggakan.");
  if (!contacts.tiktok) add("kontak", "Tautan TikTok.");
  if (!contacts.email) add("kontak", "Email kerja sama.");
  return items;
}

function TournamentForm({ t }: { t?: Tournament }) {
  const photos = t?.photos ?? [];
  return (
    <DataForm
      action="saveTournament"
      itemKey={t ? tournamentKey(t) : ""}
      version={JSON.stringify(t ?? "baru")}
      resetOnSave={!t}
      remove={t && { action: "deleteTournament", question: `Hapus ${t.name} beserta fotonya? Tidak bisa dibatalkan.` }}
    >
      <Field label="Nama turnamen" name="name" value={t?.name} required wide />
      <Field label="Tanggal mulai" name="date" type="date" value={t?.date} required />
      <Field label="Tanggal selesai" name="until" type="date" value={t?.until} hint="Kosongkan bila hanya satu hari." />
      <label className="field">
        <span>Jenis</span>
        <select name="kind" defaultValue={t?.kind ?? "sgx"}>
          <option value="sgx">Turnamen SGX (dikelola SGX)</option>
          <option value="diikuti">Diikuti anggota</option>
        </select>
      </label>
      <Field label="Dikelola bersama" name="partners" value={t?.partners?.join(", ")} hint="Pisahkan nama dengan koma." />
      <TwoLanguages label="Lokasi" name="location" value={t?.location} />
      <TwoLanguages label="Keterangan" name="about" value={t?.about} />
      <label className="field field-wide">
        <span>Juara</span>
        <textarea
          name="results"
          rows={3}
          defaultValue={t?.results?.map((r) => `${r.place} ${r.name}`).join("\n")}
          placeholder={"1 Nama juara\n2 Nama runner-up"}
        />
        <small>Satu baris per orang, diawali nomor juara.</small>
      </label>
      <Field label="Tautan bracket atau video" name="link" type="url" value={t?.link} wide placeholder="https://" />

      {photos.length > 0 && (
        <fieldset className="field-wide photo-edit">
          <legend>Foto tersimpan</legend>
          {photos.map((photo, i) => (
            <div className="photo-row" key={photo.src}>
              {/* Pratinjau kecil; halaman ini hanya untuk pengisi di localhost. */}
              <img src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" />
              <div className="photo-fields">
                <TwoLanguages label={`Isi foto ${i + 1}`} name={`alt_${i}`} value={photo.alt} />
                <label className="check">
                  <input type="radio" name="cover" value={photo.src} defaultChecked={i === 0} /> Jadikan sampul
                </label>
                <label className="check">
                  <input type="checkbox" name={`remove_${i}`} /> Hapus foto ini
                </label>
              </div>
            </div>
          ))}
        </fieldset>
      )}
      <label className="field field-wide">
        <span>Tambah foto</span>
        <input name="newPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple />
        <small>JPG, PNG, atau WebP, maksimal 10 foto, 15 MB dan 40 megapiksel per foto, 32 MB per formulir. Keterangan foto bisa diisi setelah disimpan.</small>
      </label>
    </DataForm>
  );
}

async function PartnerForm({ p }: { p?: Partner }) {
  const preview = p && await previewLogo(p);
  return (
    <DataForm
      action="savePartner"
      itemKey={p?.name ?? ""}
      version={JSON.stringify(p ?? "baru")}
      resetOnSave={!p}
      remove={p && { action: "deletePartner", question: `Hapus ${p.name} beserta logonya? Tidak bisa dibatalkan.` }}
    >
      <Field label="Nama mitra" name="name" value={p?.name} required />
      <label className="field">
        <span>Jenis</span>
        <select name="type" defaultValue={p?.type ?? "sponsor"}>
          {partnerTypes.map((type) => (
            <option key={type} value={type}>
              {typeLabels[type]}
            </option>
          ))}
        </select>
      </label>
      <TwoLanguages label="Bentuk dukungan" name="support" value={p?.support} />
      <Field label="Di acara apa" name="events" value={p?.events} />
      <Field label="Tautan mitra" name="link" type="url" value={p?.link} placeholder="https://" />
      {p?.logo && (
        <div className="field-wide logo-edit">
          {preview ? <img src={preview} alt={`Logo ${p.name} yang tersimpan`} width={p.logo.width} height={p.logo.height} /> : <small>Logo belum tersedia di komputer ini.</small>}
          <label className="check">
            <input type="checkbox" name="removeLogo" /> Hapus logo
          </label>
        </div>
      )}
      <label className="field field-wide">
        <span>{p?.logo ? "Ganti logo" : "Logo"}</span>
        <input name="logo" type="file" accept="image/png,image/webp,image/jpeg" />
        <small>JPG, PNG, atau WebP hingga 15 MB dan 40 megapiksel. Logo tanpa izin hanya tersimpan di komputer ini.</small>
      </label>
      <label className="check field-wide">
        <input type="checkbox" name="approved" defaultChecked={p?.approved} /> Mitra mengizinkan nama dan logonya dipajang
        di situs. Tanpa centang ini mitra tidak tampil.
      </label>
    </DataForm>
  );
}

export default async function Kelola() {
  const [tournaments, partners, profile, contacts] = await Promise.all([
    read<Tournament[]>("tournaments"),
    read<Partner[]>("partners"),
    read<Profile>("profile"),
    read<Contacts>("contacts"),
  ]);
  const gaps = missing(tournaments, partners, profile, contacts);
  const sorted = [...tournaments].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <header className="kelola-head">
        <div className="wrap">
          <h1>Kelola data SGX</h1>
          <p>
            Halaman ini hanya ada di komputer yang menjalankan <code>npm run dev</code>. Isian tersimpan ke berkas proyek.
            Agar tampil di situs publik, perubahannya perlu di-commit dan dipublikasikan ulang.
          </p>
          <nav aria-label="Bagian halaman">
            <a href="#belum">Belum diisi</a>
            <a href="#turnamen">Turnamen</a>
            <a href="#mitra">Mitra</a>
            <a href="#profil">Profil SGX</a>
            <a href="#kontak">Kontak</a>
            <a href="/" target="_blank" rel="noopener">
              Lihat situs
            </a>
          </nav>
        </div>
      </header>

      <main className="wrap kelola">
        <section id="belum" aria-labelledby="belum-judul">
          <h2 id="belum-judul">Yang belum diisi</h2>
          {gaps.length === 0 ? (
            <p>Semua data sudah terisi.</p>
          ) : (
            <ul className="gaps">
              {gaps.map((g) => (
                <li key={g.section + g.text}>
                  <a href={`#${g.section}`}>{g.section}</a> {g.text}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="turnamen" aria-labelledby="turnamen-judul">
          <h2 id="turnamen-judul">Turnamen</h2>
          <p>Turnamen SGX tampil di beranda. Tambahkan juga turnamen kelolaan SGX yang belum tercatat.</p>
          <details className="item item-new">
            <summary>Tambah turnamen</summary>
            <TournamentForm />
          </details>
          {sorted.length === 0 && <p>Belum ada turnamen. Tambahkan yang pertama lewat &quot;Tambah turnamen&quot;.</p>}
          {sorted.map((t) => (
            <details className="item" key={tournaments.indexOf(t)}>
              <summary>
                {t.name}
                <span>
                  {t.date}, {t.kind === "sgx" ? "Turnamen SGX" : "diikuti"}
                </span>
              </summary>
              <TournamentForm t={t} />
            </details>
          ))}
        </section>

        <section id="mitra" aria-labelledby="mitra-judul">
          <h2 id="mitra-judul">Sponsor dan mitra</h2>
          <details className="item item-new">
            <summary>Tambah mitra</summary>
            <PartnerForm />
          </details>
          {partners.length === 0 && <p>Belum ada mitra. Tambahkan yang pertama lewat &quot;Tambah mitra&quot;.</p>}
          {partners.map((p, i) => (
            <details className="item" key={i}>
              <summary>
                {p.name}
                <span>
                  {typeLabels[p.type]}, {p.approved ? "tampil" : "belum tampil"}
                </span>
              </summary>
              <PartnerForm p={p} />
            </details>
          ))}
        </section>

        <section id="profil" aria-labelledby="profil-judul">
          <h2 id="profil-judul">Profil SGX</h2>
          <p>Fakta di bagian &quot;SGX itu apa?&quot;. Yang dikosongkan tidak ditampilkan.</p>
          <DataForm action="saveProfile" version={JSON.stringify(profile)}>
            <Field label="Tahun berdiri" name="founded" value={profile.founded} wide />
            <TwoLanguages label="Kegiatan rutin" name="activities" value={profile.activities} />
            <TwoLanguages label="Tempat main" name="base" value={profile.base} />
            <TwoLanguages label="Yang paling dibanggakan" name="highlight" value={profile.highlight} />
          </DataForm>
        </section>

        <section id="kontak" aria-labelledby="kontak-judul">
          <h2 id="kontak-judul">Kontak</h2>
          <DataForm action="saveContacts" version={JSON.stringify(contacts)}>
            <Field label="Email kerja sama" name="email" type="email" value={contacts.email} />
            <Field label="TikTok" name="tiktok" type="url" value={contacts.tiktok} placeholder="https://www.tiktok.com/@" />
            <Field label="Instagram" name="instagram" type="url" value={contacts.instagram} required />
            <Field label="YouTube" name="youtube" type="url" value={contacts.youtube} required />
            <Field label="Tautan WhatsApp" name="whatsapp" type="url" value={contacts.whatsapp} required />
            <Field label="Server Discord" name="discord" type="url" value={contacts.discord} required />
            <Field label="Alamat" name="address" value={contacts.address} required wide />
          </DataForm>
        </section>
      </main>
    </>
  );
}
