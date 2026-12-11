import {IconBrandGoogleDrive} from '@tabler/icons-react';
import {FormattedMessage} from 'react-intl';
import {useLocation, useNavigate} from 'react-router';
import {
  googleDriveService,
  isGoogleDriveConfigured,
} from '../datasource/google_drive_service';
import {buildSearchWithPreservedLang} from '../util/locale';
import {MenuItem, MenuType} from './menu_item';

interface Props {
  menuType: MenuType;
  onTokenAcquired?: () => void;
}

/**
 * Component representing the Google Drive menu option.
 * It handles authenticating the user and launching the Google Picker to select files.
 */
export function GoogleDriveMenu(props: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  // Do not render the menu item if Google Drive API credentials are not configured.
  if (!isGoogleDriveConfigured()) {
    return null;
  }

  async function handleClick() {
    try {
      // 1. Request access token
      await googleDriveService.requestToken();
      if (props.onTokenAcquired) {
        props.onTokenAcquired();
      }
      // 2. Open Google Picker
      await googleDriveService.showPicker((fileId) => {
        navigate({
          pathname: '/view',
          search: buildSearchWithPreservedLang(location.search, {
            source: 'google-drive',
            fileId,
          }),
        });
      });
    } catch (err) {
      console.error('Failed Google Drive login/file picking:', err);
    }
  }

  return (
    <MenuItem onClick={handleClick} menuType={props.menuType}>
      <IconBrandGoogleDrive
        size={18}
        style={{marginRight: 6, verticalAlign: 'middle'}}
      />
      <FormattedMessage
        id="menu.load_from_google_drive"
        defaultMessage="Load from Google Drive"
      />
    </MenuItem>
  );
}
