CREATE TABLE `sisa_awal_pindahan` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`transaksi_id` integer NOT NULL,
	`jumlah` integer NOT NULL,
	`dipindah_pada` integer NOT NULL,
	FOREIGN KEY (`transaksi_id`) REFERENCES `transaksi`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sisa_awal_pindahan_transaksi_id_unique` ON `sisa_awal_pindahan` (`transaksi_id`);--> statement-breakpoint
CREATE TABLE `tutup_buku` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tahun` integer NOT NULL,
	`status` text NOT NULL,
	`sisa_awal` integer NOT NULL,
	`masuk` integer NOT NULL,
	`keluar` integer NOT NULL,
	`sisa_akhir` integer NOT NULL,
	`jumlah_catatan` integer NOT NULL,
	`kas_tunai` integer,
	`kas_rekening` integer,
	`catatan` text,
	`ditutup_pada` integer NOT NULL,
	`dibuka_pada` integer,
	`alasan_buka` text,
	`diubah_pada` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tutup_buku_tahun_unique` ON `tutup_buku` (`tahun`);--> statement-breakpoint
CREATE TABLE `tutup_buku_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tahun` integer NOT NULL,
	`aksi` text NOT NULL,
	`data` text NOT NULL,
	`dibuat_pada` integer NOT NULL
);
