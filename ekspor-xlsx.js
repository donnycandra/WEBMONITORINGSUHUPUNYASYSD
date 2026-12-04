// Tahap 3 (Laporan): Ekspor laporan analisis ke format .xlsx murni tanpa dependensi eksternal

(function () {
  const CRC_TABEL = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABEL[i] = c >>> 0;
  }

  const crc32 = bytes => {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABEL[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  };

  function bungkusZip(berkas) {
    const enc = new TextEncoder(), lokal = [], pusat = [];
    let offset = 0;
    berkas.forEach(([nama, isi]) => {
      const nb = enc.encode(nama), db = enc.encode(isi), crc = crc32(db);
      const lfh = new Uint8Array(30 + nb.length), lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034B50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, db.length, true); lv.setUint32(22, db.length, true);
      lv.setUint16(26, nb.length, true); lfh.set(nb, 30);
      lokal.push(lfh, db);

      const cdh = new Uint8Array(46 + nb.length), cv = new DataView(cdh.buffer);
      cv.setUint32(0, 0x02014B50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, db.length, true); cv.setUint32(24, db.length, true);
      cv.setUint16(28, nb.length, true); cv.setUint32(42, offset, true); cdh.set(nb, 46);
      pusat.push(cdh);
      offset += lfh.length + db.length;
    });
    const eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true); ev.setUint16(8, berkas.length, true); ev.setUint16(10, berkas.length, true);
    ev.setUint32(12, pusat.reduce((s, b) => s + b.length, 0), true); ev.setUint32(16, offset, true);
    return new Blob([...lokal, ...pusat, eocd], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const STYLES_XML = `${XML_HEAD}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><color rgb="FF000000"/><name val="Calibri"/></font><font><b/><sz val="13"/><color rgb="FF000000"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><color rgb="FF000000"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF00B050"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFCCFBF1"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF0FDFA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`;

  window.downloadCSV = function () {
    const { esc, adalahModeDry, ringkasanAngka, ambilSemuaRiwayat } = window.SBSSensor;
    const semuaDataRiwayat = ambilSemuaRiwayat();
    if (!semuaDataRiwayat.length) return alert('Belum ada data laporan untuk diunduh.');

    const { rata: rataSuhu, min: minSuhu, max: maxSuhu } = ringkasanAngka(semuaDataRiwayat, 'suhu', 1, '-');
    const { rata: rataLembap, min: minLembap, max: maxLembap } = ringkasanAngka(semuaDataRiwayat, 'kelembapan', 0, '-');
    const teksAC = x => x.status_ac || (adalahModeDry(x.status_ac, x.indikator) ? 'AC Mode Dry (Aktif Otomatis)' : 'AC Mode Normal');

    const lebar = [8, 26, 15, 18, 40, 34];
    semuaDataRiwayat.forEach(x => {
      lebar[1] = Math.max(lebar[1], String(x.waktu ?? '').length + 4);
      lebar[4] = Math.max(lebar[4], String(x.indikator ?? '').length + 4);
      lebar[5] = Math.max(lebar[5], String(teksAC(x)).length + 4);
    });

    const col = c => String.fromCharCode(65 + c);
    const baris = [], merges = [];
    let rowNum = 1;

    const sel = (r, c, v, s, num) => {
      const refSel = `${col(c)}${r}`;
      return num && v !== '' && v != null && !Number.isNaN(Number(v))
        ? `<c r="${refSel}" s="${s}"><v>${Number(v)}</v></c>`
        : `<c r="${refSel}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    };

    const tambah = (specs, ht = 22) => {
      const r = rowNum++;
      const xml = specs.map(([c1, c2, v, s, num]) => {
        if (c2 > c1) merges.push(`${col(c1)}${r}:${col(c2)}${r}`);
        let out = '';
        for (let c = c1; c <= c2; c++) out += sel(r, c, c === c1 ? v : '', s, c === c1 && num);
        return out;
      }).join('');
      baris.push(`<row r="${r}" ht="${ht}" customHeight="1">${xml}</row>`);
    };

    const user = window.SBSAuth.ambilUserAktif();
    const namaUser = user?.nama?.trim() || '-';
    const akunUser = user?.akun?.trim() || '-';
    const instansiUser = user?.instansi?.trim() || '-';

    tambah([[0, 5, 'LAPORAN ANALISIS MONITORING SICK BUILDING SYNDROME (SBS)', 1]], 28);
    [['Tanggal Download', new Date().toLocaleString('id-ID')], ['Pengguna', `${namaUser} (@${akunUser})`], ['Instansi / Lokasi', instansiUser]]
      .forEach(([k, v]) => tambah([[0, 1, k, 4], [2, 5, v, 5]]));

    tambah([[0, 5, 'TABEL 1. KESIMPULAN DAN SARAN', 2]], 26);
    tambah([[0, 0, 'No', 3], [1, 1, 'Bagian', 3], [2, 5, 'Uraian', 3]], 24);
    [[1, 'Kesimpulan'], [2, 'Saran']].forEach(([no, bag]) => tambah([[0, 0, no, 6, true], [1, 1, bag, 7], [2, 5, '', 8]], 36));

    tambah([[0, 5, 'TABEL 2. RINGKASAN STATISTIK SENSOR', 2]], 26);
    tambah([[0, 1, 'Parameter', 3], [2, 3, 'Nilai', 3], [4, 5, 'Keterangan', 3]], 30);
    [
      ['Total Data Riwayat', `${semuaDataRiwayat.length} data`, 'Tersimpan di database'],
      ['Rata-rata Suhu', `${rataSuhu} °C`, 'Rentang nyaman 23–26 °C'],
      ['Suhu Minimum / Maksimum', `${minSuhu} °C / ${maxSuhu} °C`, 'Nilai ekstrem suhu'],
      ['Rata-rata Kelembapan', `${rataLembap} %`, 'Ideal kelembapan 40–60 %'],
      ['Kelembapan Minimum / Maksimum', `${minLembap} % / ${maxLembap} %`, 'Nilai ekstrem kelembapan']
    ].forEach(([p, n, ket]) => tambah([[0, 1, p, 6], [2, 3, n, 6], [4, 5, ket, 6]]));

    tambah([[0, 5, 'TABEL 3. RIWAYAT DATA SENSOR', 2]], 24);
    tambah([[0, 0, 'No', 3], [1, 1, 'Waktu Pencatatan', 3], [2, 2, 'Suhu (°C)', 3], [3, 3, 'Kelembapan (%)', 3], [4, 4, 'Indikator Kondisi', 3], [5, 5, 'Tindakan AC (Sismin 2)', 3]], 30);
    semuaDataRiwayat.forEach((x, i) => tambah([
      [0, 0, i + 1, 6, true], [1, 1, x.waktu ?? '-', 6], [2, 2, x.suhu ?? '-', 6, true],
      [3, 3, x.kelembapan ?? '-', 6, true], [4, 4, x.indikator ?? '-', 6], [5, 5, teksAC(x), 6]
    ]));

    const colsXml = lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
    const mergeXml = merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '';
    const sheet1Xml = `${XML_HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>${colsXml}</cols><sheetData>${baris.join('')}</sheetData>${mergeXml}</worksheet>`;

    const blob = bungkusZip([
      ['[Content_Types].xml', `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
      ['_rels/.rels', `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${XML_HEAD}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Laporan SBS" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES_XML],
      ['xl/worksheets/sheet1.xml', sheet1Xml]
    ]);

    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `Laporan_Analisis_SBS_${new Date().toLocaleDateString('en-CA')}.xlsx` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
})();
