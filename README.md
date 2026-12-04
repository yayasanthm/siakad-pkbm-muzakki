# SIAKAD & Raport Digital — PKBM Muzakki Kotabaru

Sistem Informasi Akademik dan Raport Digital untuk pengelolaan pendidikan kesetaraan **PKBM Muzakki Kotabaru** (Paket A Setara SD Kelas 4–6, Paket B Setara SMP Kelas 7–9, dan Paket C Setara SMA Kelas 10–12).

## Identitas Default Lembaga

- **Nama Lembaga**: PKBM MUZAKKI
- **Nama Tampilan**: PKBM MUZAKKI KOTABARU
- **Alamat**: Jl. Jendral Sudirman RT.07, Kelurahan Kotabaru Hilir, Kecamatan Pulau Laut Utara, Kabupaten Kotabaru, Provinsi Kalimantan Selatan.
- **Nomor HP**: 0878-8888-8489
- **Kepala PKBM**: Kholidah, S.Pd.
- **NPSN, Email, Kode Pos**: Dapat diisi dan diperbarui pada menu **Pengaturan Lembaga**.

## Pengembangan Lokal & Validasi

```bash
npm install
npm run dev
```

Validasi tipe, pengujian aturan akademik, dan build produksi:

```bash
npm run lint
npm test
npm run build
```

## Panduan Deploy ke GitHub & Publish ke Vercel

### 1. Upload ke GitHub

Buat repository baru di GitHub (misalnya `siakad-pkbm-muzakki`), lalu jalankan perintah berikut dari folder proyek:

```bash
git init -b main
git add .
git commit -m "Initial commit: SIAKAD & Raport Digital PKBM Muzakki Kotabaru"
git remote add origin https://github.com/<USERNAME_GITHUB>/siakad-pkbm-muzakki.git
git push -u origin main
```

> Catatan: Berkas `firebase-applet-config.json` memang ikut disertakan ke repositori karena berisi konfigurasi klien publik Firebase agar Vercel dapat melakukan build aplikasi secara langsung.

### 2. Publish ke Vercel

1. Buka [vercel.com](https://vercel.com) dan masuk menggunakan akun GitHub Anda.
2. Klik **Add New... -> Project**, lalu pilih repository `siakad-pkbm-muzakki`.
3. Pengaturan build sudah dikonfigurasi otomatis oleh `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Klik **Deploy** dan tunggu hingga proses build selesai serta memperoleh URL produksi (misalnya `https://siakad-pkbm-muzakki.vercel.app`).

### 3. Pengaturan Wajib Agar Login Google, Drive, dan Sheets Berfungsi di URL Vercel

Setelah mendapat URL domain Vercel (`https://<nama-app>.vercel.app`), daftarkan domain tersebut pada dua tempat:

1. **Firebase Console** (`gen-lang-client-0039596225`) -> **Authentication** -> **Settings** -> **Authorized domains** -> **Add domain** -> masukkan `<nama-app>.vercel.app`.
2. **Google Cloud Console** (`gen-lang-client-0039596225`) -> **APIs & Services** -> **Credentials** -> buka OAuth 2.0 Client ID `222843225104-g3gng0su2uiakiabaevu71nbrdnrcsj7.apps.googleusercontent.com` -> tambahkan `https://<nama-app>.vercel.app` ke **Authorized JavaScript origins**.
