import React, { useEffect, useState } from 'react';
import axios from "axios";
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Section from "@/Components/Section";
import { Head, usePage } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../TranslationContext';
import AccountSummary from "./Dashboard/AccountSummary";
import DelayAnalytics from "./Dashboard/DelayAnalytics";
import DrawResults from "./Dashboard/DrawResults";
import DrawResultsTriples from "./Dashboard/DrawResultsTriples";
import RecentBets from "./Dashboard/RecentBets";
import RecentBetsTriple from "./Dashboard/RecentBetsTriple";
import SpecialStrategies from "./Dashboard/SpecialStrategies";
import { getImage } from "@/Utils/GetImages";
import ModalCustom from "@/Components/ModalCustom";

export default function Dashboard() {
  const user = usePage().props.auth.user;
  const { t } = useTranslation();
  const [balance, setBalance] = useState(0);
  const [dataSummary, setDataSummary] = useState([]);
  const [dataResults, setDataResults] = useState([]);
  const [dataLottery, setDataLottery] = useState([]);
  const [dataMostDelay, setDataMostDelay] = useState([]);
  const [dataTodayBets, setDataTodayBets] = useState([]);
  const [dataTodayBetsTriple, setDataTodayBetsTriple] = useState([]);
  const [dataStrategies, setDataStrategies] = useState([]);
  const [nameLotteryDefault, setNameLotteryDefault] = useState([]);
  const [folderLotteryDefault, setFolderLotteryDefault] = useState([]);
  const [error, setError] = useState(null);
  const [openModalInfo, setOpenModalInfo] = useState(false);
  const [imageInfo, setImageInfo] = useState('logo_lottus');


  const fetchDashboard = async () => {
    if (user.status !== '') {
      setImageInfo(getImage('logo_lottus'));
      setOpenModalInfo(true);
    }
    try {
      const apiUrl = '/dashboard/data';
      const response = await axios.get(apiUrl);
      const data = response.data[0];
      setDataSummary(data.summary);
      setDataResults(data.results);
      setDataLottery(data.lotteries);
      setDataMostDelay(data.mostDelayed);
      setDataTodayBets(data.todayBets);
      setDataTodayBetsTriple(data.todayBetsTriple);
      setDataStrategies(data.specialStrategies);
      setNameLotteryDefault(data.lotteries[0].name);
      setFolderLotteryDefault(data.lotteries[0].id);
    } catch (e) {
      console.error("Fallo al cargar los datos:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar los datos del dashboard. ${errorMessage}`);
    }
  };

  const closeInfo = async () => {
    try {
      const apiUrl = '/dashboard/info';
      const response = await axios.post(apiUrl, {show: 1});
      const data = response.data;
      if (data.success) {
        setOpenModalInfo(false);
      }
    } catch (e) {
      console.error("Fallo al cargar los datos:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar los datos del dashboard. ${errorMessage}`);
    }
  }

  const fetchBalance = async () => {
    try {
      const apiUrl = '/wallet/get-balance';
      const response = await axios.get(apiUrl);
      setBalance(response.data.balance.toFixed(2));
    } catch (e) {
      console.error("Fallo al cargar los datos del saldo:", e);
      const errorMessage = e.response && e.response.data
        ? `Error del servidor: ${e.response.status}`
        : `Error de red/petición: ${e.message}`;
      setError(`Error al cargar el saldo. ${errorMessage}`);
    }
  };

  const openBoxModal = () => {
    setOpenModalInfo(true);
  };

  useEffect(() => {
    fetchBalance();
    fetchDashboard();
  }, []);

  return (
    <AuthenticatedLayout
      header={
        <div>
          <h2 className="text-xl font-semibold leading-tight text-gray-800">
            <FontAwesomeIcon icon="couch" /> {t("Lobby")}
          </h2>
        </div>
      }
    >
      <Head title={t("Dashboard")} />
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4 p-4'>
        <ModalCustom
          open={openModalInfo}
          titleModal=''
          iconTitle=''
          showBtnClose={true}
          maxWidth = 'full'
          onClose={() => closeInfo()}
          dialogClassName='flex justify-center'
        >
          <img src={imageInfo} />
        </ModalCustom>

        <div className='lg:col-span-7'>
          <Section className='mb-4' classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
            <AccountSummary balance={balance} data={dataSummary} />
          </Section>

          <Section className="mt-4" classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
            <RecentBets dataBets={dataTodayBets} dataLottery={dataLottery} />
          </Section>

          <Section className="mt-4" classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
            <RecentBetsTriple dataBets={dataTodayBetsTriple} dataLottery={dataLottery} />
          </Section>

          <Section classBody='mt-4 !p-4 !rounded-[16px] !border-4 !border-blue-100'>
            {/* <DelayAnalytics dataDelay={dataMostDelay} dataLottery={dataLottery} /> */}
            <SpecialStrategies dataStrategies={dataStrategies} lottery={dataLottery} />
          </Section>

        </div>

        <div className='lg:col-span-5'>
          <Section classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
            <DrawResults data={dataResults} lottery={dataLottery} lotteryName={ nameLotteryDefault} lotteryFolder={folderLotteryDefault } />
          </Section>

          <Section className="mt-4" classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
            <DrawResultsTriples data={dataResults} lottery={dataLottery} lotteryName={ nameLotteryDefault} lotteryFolder={folderLotteryDefault } />
          </Section>

          <Section className="mt-4" classBody='!p-4 !rounded-[16px] !border-4 !border-blue-100'>
            {/* <SpecialStrategies dataStrategies={dataStrategies} lottery={dataLottery} /> */}
            <DelayAnalytics dataDelay={dataMostDelay} dataLottery={dataLottery} />
          </Section>
        </div>
      </div>

    </AuthenticatedLayout>
  );
}
